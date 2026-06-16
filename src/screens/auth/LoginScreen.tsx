import React, { useState } from 'react';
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
// Wave height — ~38% of screen width gives the same proportions as the reference
const WAVE_H = SCREEN_W * 0.38;

export function LoginScreen({ navigation }: any) {
  const setUser = useAuthStore((s) => s.setUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Toast.show({ type: 'error', text1: 'Fields cannot be empty' });
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.login({
        email: email.trim().toLowerCase(),
        password: password.trim(),
      });
      if (res.success && res.data) {
        await setUser(res.data);
        Toast.show({ type: 'success', text1: `Namaste, ${res.data.firstName}!` });
      }
    } catch (e: any) {
      console.log('[Mobile Auth Login Error]', e);
      const errMsg = e.response?.data?.message || e.message || 'Invalid email or password';
      if (errMsg.toLowerCase().includes('verify')) {
        Toast.show({
          type: 'info',
          text1: 'Verification Required',
          text2: 'Redirecting to verify your account...',
        });
        try {
          await authApi.resendOtp(email.trim().toLowerCase());
        } catch {
          // ignore error if sent too quickly
        }
        navigation.navigate('Register', {
          showOtp: true,
          email: email.trim().toLowerCase(),
        });
      } else {
        Toast.show({ type: 'error', text1: errMsg });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}>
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
              {/*
                Wave path traced from reference mockup:
                - Starts full-height at top-left corner (0,0)
                - Left wall goes down to ~y=118 (wave bottom-left)
                - Smooth cubic bezier: dips to ~y=148 around x=120, then rises and flows
                  across to end at ~y=120 on the right edge
                - Right wall goes back up to (390,0)
              */}
              <Path
                d="M 0 0 L 0 118 C 60 148, 160 148, 240 118 C 300 96, 350 110, 390 120 L 390 0 Z"
                fill="#4D8D40"
              />
            </Svg>
          </View>

          <View style={styles.formContainer}>
            {/* ── LOGO ── */}
            <View style={styles.logoSection}>
              <Image
                source={require('../../../assets/rekore-logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>

            {/* ── HEADING ── */}
            <View style={styles.headingSection}>
              <Text style={styles.headingTitle}>Marketplace login</Text>
              <Text style={styles.headingSub}>Sign in to your organization account</Text>
            </View>

            {/* ── FORM ── */}
            <View style={styles.form}>
              {/* Email */}
              <View style={styles.inputContainer}>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                  placeholderTextColor="#8FA88A"
                />
              </View>

              {/* Password */}
              <View style={styles.inputContainer}>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  secureTextEntry={!showPw}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.input, { flex: 1 }]}
                  placeholderTextColor="#8FA88A"
                />
                <TouchableOpacity
                  onPress={() => setShowPw(!showPw)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <Ionicons
                    name={showPw ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#6B8F6A"
                  />
                </TouchableOpacity>
              </View>

              {/* Sign In Button */}
              <TouchableOpacity
                style={styles.signInBtn}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.87}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.signInBtnText}>Sign in</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* ── SIGN UP LINK ── */}
            <TouchableOpacity
              style={styles.signUpContainer}
              onPress={() => navigation.navigate('Register')}
              activeOpacity={0.7}>
              <Text style={styles.signUpText}>
                New to Rekore? <Text style={styles.signUpLinkText}>Create Your Account</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  kav: {
    flex: 1,
  },

  // ── Wave ───────────────────────────────────────────────────────────────────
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
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 30,
    justifyContent: 'center',
    paddingTop: 24,
    paddingBottom: 24,
  },

  // ── Logo ───────────────────────────────────────────────────────────────────
  logoSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoImage: {
    width: 180,
    height: 62,
  },

  // ── Heading ────────────────────────────────────────────────────────────────
  headingSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headingTitle: {
    fontFamily: F.regular,
    fontSize: 26,
    color: '#1A3124',
    marginBottom: 6,
    letterSpacing: 0,
  },
  headingSub: {
    fontFamily: F.regular,
    fontSize: 13.5,
    color: '#9BA89C',
    letterSpacing: 0.1,
  },

  // ── Form ───────────────────────────────────────────────────────────────────
  form: {
    width: '100%',
    gap: 12,
    marginBottom: 24,
  },
  inputContainer: {
    height: 54,
    borderRadius: 14,
    backgroundColor: '#EFF3EA',
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontFamily: F.regular,
    fontSize: 15,
    color: '#1A3124',
    height: '100%',
    paddingVertical: 0,
  },
  eyeBtn: {
    paddingLeft: 6,
  },

  // ── Sign-in button ─────────────────────────────────────────────────────────
  signInBtn: {
    height: 54,
    backgroundColor: '#1B3322',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  signInBtnText: {
    fontFamily: F.bold,
    color: '#ffffff',
    fontSize: 16,
    letterSpacing: 0.3,
  },

  // ── Sign-up link ───────────────────────────────────────────────────────────
  signUpContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  signUpText: {
    fontFamily: F.regular,
    fontSize: 13.5,
    color: '#9BA89C',
  },
  signUpLinkText: {
    fontFamily: F.bold,
    color: '#4D8D40',
  },
});
