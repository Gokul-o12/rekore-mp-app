import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { authApi } from '@/api/auth.api';
import { useAuthStore } from '@/store/auth.store';
import { Ionicons } from '@expo/vector-icons';
import { F } from '@/theme/typography';
import Svg, { Path } from 'react-native-svg';

const { width: SCREEN_W } = Dimensions.get('window');
const WAVE_H = SCREEN_W * 0.38;

export function RegisterScreen({ navigation, route }: any) {
  const setUser = useAuthStore((s) => s.setUser);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const validateEmailClient = (val: string) => {
    if (!val) {
      setEmailError('');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setEmailError('Invalid email format (e.g. name@company.com)');
      return;
    }
    const parts = val.trim().toLowerCase().split('@');
    if (parts.length < 2) return;
    const domain = parts[1];
    const blacklisted = [
      'yopmail.com',
      'mailinator.com',
      'tempmail.com',
      'dispostable.com',
      'guerrillamail.com',
      '10minutemail.com',
      'trashmail.com',
      'getairmail.com',
      'sharklasers.com',
      'guerrillamailblock.com',
      'guerrillamail.net',
      'guerrillamail.org',
    ];
    if (blacklisted.includes(domain)) {
      setEmailError('Disposable/unsecured email domains are not allowed.');
      return;
    }
    setEmailError('');
  };

  const validatePhoneClient = (val: string) => {
    if (!val) {
      setPhoneError('');
      return;
    }
    const cleaned = val.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setPhoneError('Phone number must contain exactly 10 digits.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setPhoneError('Indian mobile must start with 6, 7, 8 or 9.');
      return;
    }

    if (/^(\d)\1{9}$/.test(cleaned)) {
      setPhoneError('Phone cannot consist of repeated digits.');
      return;
    }

    const sequentialUp = '0123456789';
    const sequentialDown = '9876543210';
    if (sequentialUp.includes(cleaned) || sequentialDown.includes(cleaned)) {
      setPhoneError('Phone cannot consist of sequential digits.');
      return;
    }

    setPhoneError('');
  };

  // OTP Wizard State
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  useEffect(() => {
    if (route.params?.showOtp && route.params?.email) {
      setEmail(route.params.email);
      setShowOtp(true);
      setResendCooldown(60);
    }
  }, [route.params]);

  const handleRegister = async () => {
    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !password.trim()
    ) {
      Toast.show({ type: 'error', text1: 'All fields are required' });
      return;
    }
    if (emailError || phoneError) {
      Toast.show({
        type: 'error',
        text1: 'Validation Error',
        text2: 'Please resolve the email/phone warnings first.',
      });
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password: password.trim(),
      });
      if (res.success) {
        Toast.show({ type: 'success', text1: 'Verification code sent to your email!' });
        setShowOtp(true);
        setResendCooldown(60);
      } else {
        Toast.show({ type: 'error', text1: res.message || 'Registration failed' });
      }
    } catch (e: any) {
      const errMsg = e.response?.data?.message || 'Could not create account';
      Toast.show({ type: 'error', text1: errMsg });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim() || otp.length !== 6) {
      Toast.show({ type: 'error', text1: 'Enter a valid 6-digit code' });
      return;
    }
    setVerifying(true);
    try {
      const res = await authApi.verifyOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      if (res.success && res.data) {
        await setUser(res.data);
        Toast.show({ type: 'success', text1: `Welcome to Rekore, ${res.data.firstName}!` });
      } else {
        Toast.show({ type: 'error', text1: res.message || 'Verification failed' });
      }
    } catch (e: any) {
      const errMsg = e.response?.data?.message || 'Verification failed';
      Toast.show({ type: 'error', text1: errMsg });
    } finally {
      setVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    try {
      const res = await authApi.resendOtp(email.trim().toLowerCase());
      Toast.show({ type: 'success', text1: 'New code sent!' });
      setResendCooldown(60);
    } catch (e: any) {
      const errMsg = e.response?.data?.message || 'Failed to resend code';
      Toast.show({ type: 'error', text1: errMsg });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ── TOP WAVE (same as LoginScreen) ── */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* ── TOP WAVE ── */}
          <View style={styles.waveContainer}>
            <Svg
              width={SCREEN_W}
              height={WAVE_H}
              viewBox="0 0 390 148"
              preserveAspectRatio="none"
              style={styles.waveSvg}>
              <Path
                d="M 0 0 L 0 118 C 60 148, 160 148, 240 118 C 300 96, 350 110, 390 120 L 390 0 Z"
                fill="#4D8D40"
              />
            </Svg>
          </View>

          <View style={styles.content}>
            {/* ── LOGO (same style as LoginScreen) ── */}
            <View style={styles.logoSection}>
              <Image
                source={require('../../../assets/rekore-logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>

            {!showOtp ? (
              // REGISTRATION FORM VIEW
              <>
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Create Account</Text>

                  <View style={styles.row}>
                    <View style={styles.halfField}>
                      <Text style={styles.label}>First Name</Text>
                      <View style={styles.inputBox}>
                        <TextInput
                          value={firstName}
                          onChangeText={setFirstName}
                          placeholder="Arjun"
                          style={styles.input}
                          placeholderTextColor="#4D8D40"
                        />
                      </View>
                    </View>
                    <View style={styles.halfField}>
                      <Text style={styles.label}>Last Name</Text>
                      <View style={styles.inputBox}>
                        <TextInput
                          value={lastName}
                          onChangeText={setLastName}
                          placeholder="Kumar"
                          style={styles.input}
                          placeholderTextColor="#4D8D40"
                        />
                      </View>
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Email Address</Text>
                    <View style={[styles.inputBox, emailError ? { borderColor: '#1A3124' } : null]}>
                      <TextInput
                        value={email}
                        onChangeText={(val) => {
                          setEmail(val);
                          validateEmailClient(val);
                        }}
                        placeholder="arjun@gmail.com"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        style={styles.input}
                        placeholderTextColor="#4D8D40"
                      />
                    </View>
                    {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Phone Number</Text>
                    <View style={[styles.inputBox, phoneError ? { borderColor: '#1A3124' } : null]}>
                      <TextInput
                        value={phone}
                        onChangeText={(val) => {
                          const cleanedVal = val.replace(/\D/g, '').slice(0, 10);
                          setPhone(cleanedVal);
                          validatePhoneClient(cleanedVal);
                        }}
                        placeholder="e.g. 9876543210"
                        keyboardType="phone-pad"
                        style={styles.input}
                        placeholderTextColor="#4D8D40"
                        maxLength={10}
                      />
                    </View>
                    {phoneError ? <Text style={styles.errorText}>{phoneError}</Text> : null}
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Password</Text>
                    <View style={styles.inputBox}>
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Min. 8 characters"
                        secureTextEntry={!showPw}
                        autoCapitalize="none"
                        autoCorrect={false}
                        style={[styles.input, { flex: 1 }]}
                        placeholderTextColor="#4D8D40"
                      />
                      <TouchableOpacity onPress={() => setShowPw(!showPw)} style={{ padding: 6 }}>
                        <Ionicons name={showPw ? 'eye-off' : 'eye'} size={20} color="#4D8D40" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={handleRegister}
                    disabled={loading}>
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.primaryBtnText}>Join Rekore</Text>
                    )}
                  </TouchableOpacity>

                  <Text style={styles.termsText}>
                    {"By creating an account, you agree to Rekore's "}
                    <Text style={styles.link}>Conditions of Use</Text> and{' '}
                    <Text style={styles.link}>Privacy Notice</Text>.
                  </Text>
                </View>

                <View style={styles.footer}>
                  <Text style={styles.footerText}>Already have an account? </Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                    <Text style={styles.footerLink}>Sign in</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              // OTP VERIFICATION VIEW
              <View style={styles.card}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 8 }}>
                  <TouchableOpacity onPress={() => setShowOtp(false)} style={{ padding: 4 }}>
                    <Ionicons name="arrow-back" size={20} color="#1A3124" />
                  </TouchableOpacity>
                  <Text style={{ fontFamily: F.bold, fontSize: 13, color: '#1A3124' }}>
                    Go Back
                  </Text>
                </View>

                <Text style={styles.cardTitle}>Verify Email</Text>
                <Text
                  style={{
                    fontFamily: F.medium,
                    fontSize: 14,
                    color: '#1A3124',
                    marginBottom: 24,
                    lineHeight: 20,
                  }}>
                  {"We've sent a 6-digit verification code to "}
                  <Text style={{ fontFamily: F.bold, color: '#1A3124' }}>{email}</Text>
                </Text>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Verification Code</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      value={otp}
                      onChangeText={(val) => setOtp(val.replace(/\D/g, ''))}
                      placeholder="123456"
                      keyboardType="number-pad"
                      maxLength={6}
                      style={[
                        styles.input,
                        { textAlign: 'center', fontSize: 20, letterSpacing: 8, fontFamily: F.bold },
                      ]}
                      placeholderTextColor="#4D8D40"
                    />
                  </View>
                  <Text
                    style={{ fontFamily: F.medium, fontSize: 11, color: '#4D8D40', marginTop: 8 }}>
                    {"Check your spam or junk folder if you don't see it."}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleVerifyOtp}
                  disabled={verifying}>
                  {verifying ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Verify & Activate</Text>
                  )}
                </TouchableOpacity>

                <View style={{ alignItems: 'center', marginTop: 24 }}>
                  <Text style={{ fontFamily: F.medium, fontSize: 13, color: '#4D8D40' }}>
                    {"Didn't receive the code?"}
                  </Text>
                  <TouchableOpacity
                    onPress={handleResendOtp}
                    disabled={resendCooldown > 0}
                    style={{ marginTop: 8, padding: 8 }}>
                    <Text
                      style={{
                        fontFamily: F.bold,
                        color: resendCooldown > 0 ? '#4D8D40' : '#4D8D40',
                        fontSize: 14,
                      }}>
                      {resendCooldown > 0 ? `Resend Code (${resendCooldown}s)` : 'Resend Code'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },

  // ── Wave ─────────────────────────────────────────────────────────────────
  waveContainer: {
    width: SCREEN_W,
    height: WAVE_H,
  },
  waveSvg: {
    width: '100%',
    height: '100%',
  },

  // ── Scroll ─────────────────────────────────────────────────────────────────
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#ffffff',
    paddingBottom: 40,
  },

  content: { paddingHorizontal: 24, paddingTop: 20 },

  // ── Logo (same as LoginScreen) ──────────────────────────────────────────────────
  logoSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoImage: {
    width: 180,
    height: 62,
  },

  card: {
    backgroundColor: '#F5F8EC',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#4D8D40',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  cardTitle: { fontFamily: F.bold, fontSize: 22, color: '#1A3124', marginBottom: 24 },

  row: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  halfField: { flex: 1 },
  fieldGroup: { marginBottom: 18 },
  label: { fontFamily: F.semiBold, fontSize: 13, color: '#1A3124', marginBottom: 8 },
  inputBox: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4D8D40',
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: { flex: 1, fontFamily: F.regular, fontSize: 15, color: '#1A3124' },

  primaryBtn: {
    backgroundColor: '#4D8D40',
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnText: { fontFamily: F.bold, color: '#fff', fontSize: 15 },

  termsText: {
    fontFamily: F.regular,
    fontSize: 11,
    color: '#4D8D40',
    marginTop: 20,
    lineHeight: 17,
    textAlign: 'center',
  },
  link: { fontFamily: F.medium, color: '#4D8D40' },
  errorText: {
    fontFamily: F.bold,
    fontSize: 10,
    color: '#1A3124',
    marginTop: 4,
    marginLeft: 4,
    textTransform: 'uppercase',
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
    marginBottom: 40,
  },
  footerText: { fontFamily: F.medium, color: '#1A3124', fontSize: 14 },
  footerLink: { fontFamily: F.bold, color: '#4D8D40', fontSize: 14 },
});
