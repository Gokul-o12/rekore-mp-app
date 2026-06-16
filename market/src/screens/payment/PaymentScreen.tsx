import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/api/auth.api';
import { F } from '@/theme/typography';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';

type PaymentMethod = 'upi' | 'card' | 'bank';

export function PaymentScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const price = route.params?.price || 0;

  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [guardOtp, setGuardOtp] = React.useState('');
  const [guardOtpSent, setGuardOtpSent] = React.useState(false);
  const [guardLoading, setGuardLoading] = React.useState(false);
  const [guardCooldown, setGuardCooldown] = React.useState(0);

  React.useEffect(() => {
    if (guardCooldown > 0) {
      const timer = setTimeout(() => setGuardCooldown(guardCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [guardCooldown]);

  const handleSendGuardOtp = async () => {
    if (!user) return;
    setGuardLoading(true);
    try {
      await authApi.resendOtp(user.email);
      Toast.show({
        type: 'success',
        text1: 'Verification Code Sent',
        text2: 'Check your email inbox or spam.',
      });
      setGuardOtpSent(true);
      setGuardCooldown(60);
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: err.response?.data?.message || 'Failed to send code',
      });
    } finally {
      setGuardLoading(false);
    }
  };

  const handleVerifyGuardOtp = async () => {
    if (!user) return;
    if (guardOtp.length !== 6) {
      Toast.show({ type: 'error', text1: 'Invalid Code', text2: 'Please enter a 6-digit OTP' });
      return;
    }
    setGuardLoading(true);
    try {
      const res = await authApi.verifyOtp({ email: user.email, otp: guardOtp });
      if (res.success && res.data) {
        await setUser(res.data);
        Toast.show({
          type: 'success',
          text1: 'Verified',
          text2: 'Your account is now fully verified!',
        });
      } else {
        Toast.show({ type: 'error', text1: 'Error', text2: res.message || 'Verification failed' });
      }
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: err.response?.data?.message || 'Verification failed',
      });
    } finally {
      setGuardLoading(false);
    }
  };

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('upi');

  const gstRate = 0.18; // 18% GST
  const gstAmount = price * gstRate;
  const totalAmount = price + gstAmount;

  const handlePayment = () => {
    // Dummy handler for now
    Alert.alert(
      'Payment Processing',
      'This is a dummy payment page. Integration with a real payment gateway (e.g. Razorpay, Stripe) will be done in the future.',
      [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
    );
  };

  function formatCurrency(amount: number) {
    return '₹' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Complete Payment</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Order Summary */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{formatCurrency(price)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>GST (18%)</Text>
            <Text style={styles.summaryValue}>{formatCurrency(gstAmount)}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.totalLabel}>Total Payable</Text>
            <Text style={styles.totalValue}>{formatCurrency(totalAmount)}</Text>
          </View>
        </View>

        {/* Payment Methods */}
        <Text style={styles.sectionTitle}>Select Payment Method</Text>

        {/* UPI */}
        <TouchableOpacity
          style={[styles.methodCard, selectedMethod === 'upi' && styles.methodCardActive]}
          onPress={() => setSelectedMethod('upi')}>
          <View style={styles.methodIconBox}>
            <Ionicons
              name="phone-portrait-outline"
              size={24}
              color={selectedMethod === 'upi' ? '#4D8D40' : '#64748B'}
            />
          </View>
          <View style={styles.methodInfo}>
            <Text
              style={[styles.methodTitle, selectedMethod === 'upi' && styles.methodTitleActive]}>
              UPI
            </Text>
            <Text style={styles.methodDesc}>Google Pay, PhonePe, Paytm</Text>
          </View>
          <Ionicons
            name={selectedMethod === 'upi' ? 'radio-button-on' : 'radio-button-off'}
            size={24}
            color={selectedMethod === 'upi' ? '#4D8D40' : '#CBD5E1'}
          />
        </TouchableOpacity>

        {/* Credit / Debit Card */}
        <TouchableOpacity
          style={[styles.methodCard, selectedMethod === 'card' && styles.methodCardActive]}
          onPress={() => setSelectedMethod('card')}>
          <View style={styles.methodIconBox}>
            <Ionicons
              name="card-outline"
              size={24}
              color={selectedMethod === 'card' ? '#4D8D40' : '#64748B'}
            />
          </View>
          <View style={styles.methodInfo}>
            <Text
              style={[styles.methodTitle, selectedMethod === 'card' && styles.methodTitleActive]}>
              Credit / Debit Card
            </Text>
            <Text style={styles.methodDesc}>Visa, MasterCard, RuPay</Text>
          </View>
          <Ionicons
            name={selectedMethod === 'card' ? 'radio-button-on' : 'radio-button-off'}
            size={24}
            color={selectedMethod === 'card' ? '#4D8D40' : '#CBD5E1'}
          />
        </TouchableOpacity>

        {/* Bank Transfer / Net Banking */}
        <TouchableOpacity
          style={[styles.methodCard, selectedMethod === 'bank' && styles.methodCardActive]}
          onPress={() => setSelectedMethod('bank')}>
          <View style={styles.methodIconBox}>
            <Ionicons
              name="business-outline"
              size={24}
              color={selectedMethod === 'bank' ? '#4D8D40' : '#64748B'}
            />
          </View>
          <View style={styles.methodInfo}>
            <Text
              style={[styles.methodTitle, selectedMethod === 'bank' && styles.methodTitleActive]}>
              Net Banking
            </Text>
            <Text style={styles.methodDesc}>All major Indian banks</Text>
          </View>
          <Ionicons
            name={selectedMethod === 'bank' ? 'radio-button-on' : 'radio-button-off'}
            size={24}
            color={selectedMethod === 'bank' ? '#4D8D40' : '#CBD5E1'}
          />
        </TouchableOpacity>

        {/* Dummy Inputs based on selection */}
        {selectedMethod === 'card' && (
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Card Number</Text>
            <View style={styles.dummyInput}>
              <Text style={styles.dummyInputText}>XXXX XXXX XXXX XXXX</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>Expiry</Text>
                <View style={styles.dummyInput}>
                  <Text style={styles.dummyInputText}>MM/YY</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>CVV</Text>
                <View style={styles.dummyInput}>
                  <Text style={styles.dummyInputText}>***</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {selectedMethod === 'upi' && (
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>UPI ID</Text>
            <View style={styles.dummyInput}>
              <Text style={styles.dummyInputText}>username@upi</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.payBtn} onPress={handlePayment}>
          <Text style={styles.payBtnText}>Pay {formatCurrency(totalAmount)}</Text>
          <Ionicons name="lock-closed" size={16} color="#fff" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 56,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#1A3124' },
  scrollContent: { padding: 16, paddingBottom: 100 },

  card: {
    backgroundColor: '#F5F8EC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1A3124', marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  summaryLabel: { fontSize: 14, color: '#4D8D40' },
  summaryValue: { fontSize: 14, color: '#1A3124', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 12 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: '#1A3124' },
  totalValue: { fontSize: 18, fontWeight: '800', color: '#4D8D40' },

  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1A3124', marginBottom: 12 },

  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F8EC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  methodCardActive: { borderColor: '#4D8D40', backgroundColor: '#F5F8EC' },
  methodIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  methodInfo: { flex: 1 },
  methodTitle: { fontSize: 15, fontWeight: '600', color: '#1A3124', marginBottom: 4 },
  methodTitleActive: { color: '#4D8D40' },
  methodDesc: { fontSize: 12, color: '#4D8D40' },

  inputContainer: {
    backgroundColor: '#F5F8EC',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4D8D40',
    marginTop: 8,
  },
  inputLabel: {
    fontSize: 12,
    color: '#4D8D40',
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dummyInput: {
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  dummyInputText: { color: '#4D8D40', fontSize: 14 },

  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  payBtn: {
    backgroundColor: '#4D8D40',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 12,
  },
  payBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
