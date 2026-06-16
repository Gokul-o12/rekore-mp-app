import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/api/auth.api';
import { subscriptionApi } from '@/api/subscription.api';
import { F } from '@/theme/typography';
import Toast from 'react-native-toast-message';

export function SubscriptionCheckoutScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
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

  const { plan } = route.params as { plan: 'monthly' | 'yearly' };
  const isYearly = plan === 'yearly';

  const basePrice = isYearly ? 7999 : 999;
  const gst = Number((basePrice * 0.18).toFixed(2));
  const grandTotal = basePrice + gst;

  // Form states
  const [nameOnCard, setNameOnCard] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [receipt, setReceipt] = useState<any>(null);

  const handlePay = async () => {
    if (!nameOnCard || !cardNumber || !expiry || !cvv) {
      Toast.show({
        type: 'error',
        text1: 'Missing Fields',
        text2: 'Please fill in all secure payment fields',
      });
      return;
    }

    setLoading(true);
    try {
      // Simulate Razorpay/Stripe processing
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const paymentId = 'pay_mobile_sandbox_' + Math.random().toString(36).substr(2, 9);
      const res = await subscriptionApi.confirm({
        paymentId,
        planType: isYearly ? 'YEARLY' : 'MONTHLY',
        amount: grandTotal,
      });

      if (res.success && res.data) {
        setReceipt(res.data);
        setSuccess(true);

        // Real-time synchronization: Update the global Auth state
        if (user) {
          await setUser({ ...user, eliteVerified: true });
        }

        Toast.show({
          type: 'success',
          text1: 'Upgrade Successful',
          text2: 'Welcome to Rekore Elite!',
        });
      }
    } catch (err: any) {
      Toast.show({
        type: 'error',
        text1: 'Transaction Failed',
        text2: err?.response?.data?.message || 'Payment process aborted',
      });
    } finally {
      setLoading(false);
    }
  };

  if (success && receipt) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.successWrapper}>
          <View style={styles.successIconBox}>
            <Ionicons name="checkmark-circle" size={54} color="#4D8D40" />
          </View>
          <Text style={styles.successTitle}>Upgrade Successful!</Text>
          <Text style={styles.successSubtitle}>Welcome to Rekore Elite Premium</Text>

          <View style={styles.invoiceCard}>
            <View style={styles.invoiceHeader}>
              <Ionicons name="receipt-outline" size={16} color="#4D8D40" />
              <Text style={styles.invoiceHeaderTitle}>Billing Receipt</Text>
            </View>

            <View style={styles.invoiceBody}>
              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>Subscriber</Text>
                <Text style={styles.invoiceValue}>{receipt.userFullName}</Text>
              </View>
              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>Elite Plan</Text>
                <Text style={[styles.invoiceValue, { textTransform: 'uppercase' }]}>
                  {receipt.planType}
                </Text>
              </View>
              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>Timeline</Text>
                <Text style={styles.invoiceValue}>
                  {new Date(receipt.startDate).toLocaleDateString()} -{' '}
                  {new Date(receipt.endDate).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>Payment ID</Text>
                <Text style={styles.invoiceValueMono}>{receipt.paymentId}</Text>
              </View>
              <View style={[styles.invoiceRow, styles.invoiceTotalRow]}>
                <Text style={styles.invoiceTotalLabel}>Amount Paid</Text>
                <Text style={styles.invoiceTotalValue}>
                  ₹{receipt.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => navigation.navigate('Main', { screen: 'Account' })}
            style={styles.doneBtn}>
            <Text style={styles.doneBtnText}>Go to My Profile</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color="#1A3124" />
        </TouchableOpacity>
        <View style={{ marginLeft: 12 }}>
          <Text style={styles.headerSubtitle}>Upgrade Process</Text>
          <Text style={styles.headerTitle}>Checkout Invoice</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Order details */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <Ionicons name="star" size={16} color="#4D8D40" />
            <Text style={styles.summaryHeaderTitle}>Upgrade Summary</Text>
          </View>

          <View style={styles.planBadgeContainer}>
            <View style={styles.planBadge}>
              <Text style={styles.planBadgeText}>{plan} Plan</Text>
            </View>
          </View>

          <Text style={styles.summaryTitle}>Rekore Elite Subscription</Text>
          <Text style={styles.summaryDesc}>
            Unlock active verified trust status, boosted listing exposure, and zero trade
            transaction commissions.
          </Text>

          <View style={styles.invoiceBreakdown}>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Subscription Base Price</Text>
              <Text style={styles.breakdownValue}>₹{basePrice.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>GST / Services Tax (18%)</Text>
              <Text style={styles.breakdownValue}>₹{gst.toLocaleString('en-IN')}</Text>
            </View>
            <View style={[styles.breakdownRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalValue}>₹{grandTotal.toLocaleString('en-IN')}</Text>
            </View>
          </View>
        </View>

        {/* Secure Form */}
        <View style={styles.formCard}>
          <View style={styles.formHeader}>
            <Ionicons name="lock-closed" size={16} color="#4D8D40" />
            <Text style={styles.formHeaderTitle}>Secure Credit Card Gateway</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Cardholder Name</Text>
            <TextInput
              value={nameOnCard}
              onChangeText={setNameOnCard}
              placeholder="e.g. John Doe"
              placeholderTextColor="#4D8D40"
              style={styles.input}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Card Number</Text>
            <TextInput
              value={cardNumber}
              onChangeText={(t) => setCardNumber(t.replace(/\D/g, ''))}
              placeholder="4111 2222 3333 4444"
              placeholderTextColor="#4D8D40"
              maxLength={16}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>

          <View style={styles.rowInputs}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>Expiry</Text>
              <TextInput
                value={expiry}
                onChangeText={setExpiry}
                placeholder="MM/YY"
                placeholderTextColor="#4D8D40"
                maxLength={5}
                style={[styles.input, { textAlign: 'center' }]}
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.inputLabel}>CVV</Text>
              <TextInput
                value={cvv}
                onChangeText={(t) => setCvv(t.replace(/\D/g, ''))}
                placeholder="***"
                placeholderTextColor="#4D8D40"
                maxLength={3}
                secureTextEntry
                keyboardType="number-pad"
                style={[styles.input, { textAlign: 'center' }]}
              />
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handlePay}
            disabled={loading}
            style={styles.payBtn}>
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.payBtnText}>
                Secure Pay ₹{grandTotal.toLocaleString('en-IN')}
              </Text>
            )}
          </TouchableOpacity>

          <Text style={styles.secureHint}>🔒 SSL Encrypted sandbox connection</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDC4',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSubtitle: { fontFamily: F.bold, fontSize: 9, color: '#4D8D40', textTransform: 'uppercase' },
  headerTitle: { fontFamily: F.extraBold, fontSize: 16, color: '#1A3124', marginTop: 1 },
  scrollContent: { padding: 20, gap: 16, paddingBottom: 60 },

  summaryCard: {
    backgroundColor: '#F5F8EC',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E5EDC4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  summaryHeaderTitle: {
    fontFamily: F.bold,
    fontSize: 12,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  planBadgeContainer: { flexDirection: 'row', marginBottom: 12 },
  planBadge: {
    backgroundColor: '#F5F8EC',
    borderColor: '#E5EDC4',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  planBadgeText: {
    fontFamily: F.extraBold,
    fontSize: 9,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryTitle: { fontFamily: F.extraBold, fontSize: 18, color: '#1A3124', marginBottom: 6 },
  summaryDesc: {
    fontFamily: F.medium,
    fontSize: 11,
    color: '#4D8D40',
    lineHeight: 16,
    marginBottom: 16,
  },
  invoiceBreakdown: { borderTopWidth: 1, borderTopColor: '#E5EDC4', paddingTop: 14, gap: 8 },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  breakdownLabel: { fontFamily: F.medium, fontSize: 12, color: '#4D8D40' },
  breakdownValue: { fontFamily: F.bold, fontSize: 12, color: '#1A3124' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#E5EDC4', paddingTop: 12, marginTop: 4 },
  totalLabel: { fontFamily: F.extraBold, fontSize: 14, color: '#1A3124' },
  totalValue: { fontFamily: F.extraBold, fontSize: 16, color: '#4D8D40' },

  formCard: {
    backgroundColor: '#F5F8EC',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDC4',
    paddingBottom: 12,
  },
  formHeaderTitle: {
    fontFamily: F.bold,
    fontSize: 12,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputGroup: { gap: 6, marginBottom: 14 },
  inputLabel: { fontFamily: F.bold, fontSize: 9, color: '#4D8D40', textTransform: 'uppercase' },
  input: {
    fontFamily: F.semiBold,
    fontSize: 13,
    color: '#1A3124',
    borderColor: '#4D8D40',
    borderWidth: 1,
    borderRadius: 12,
    height: 44,
    paddingHorizontal: 14,
  },
  rowInputs: { flexDirection: 'row', gap: 12 },
  payBtn: {
    backgroundColor: '#4D8D40',
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    shadowColor: '#4D8D40',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  payBtnText: { fontFamily: F.extraBold, color: '#fff', fontSize: 14 },
  secureHint: {
    fontFamily: F.medium,
    fontSize: 9,
    color: '#4D8D40',
    textAlign: 'center',
    marginTop: 12,
  },

  successWrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  successIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successTitle: { fontFamily: F.extraBold, fontSize: 22, color: '#1A3124', marginBottom: 4 },
  successSubtitle: {
    fontFamily: F.bold,
    fontSize: 12,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 28,
  },
  invoiceCard: {
    width: '100%',
    backgroundColor: '#F5F8EC',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#4D8D40',
    borderRadius: 16,
    padding: 18,
    marginBottom: 28,
  },
  invoiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDC4',
    paddingBottom: 10,
    marginBottom: 14,
  },
  invoiceHeaderTitle: {
    fontFamily: F.bold,
    fontSize: 11,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  invoiceBody: { gap: 10 },
  invoiceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  invoiceLabel: { fontFamily: F.medium, fontSize: 12, color: '#4D8D40' },
  invoiceValue: { fontFamily: F.bold, fontSize: 12, color: '#1A3124' },
  invoiceValueMono: { fontFamily: F.medium, fontSize: 11, color: '#1A3124' },
  invoiceTotalRow: { borderTopWidth: 1, borderTopColor: '#E5EDC4', paddingTop: 12, marginTop: 4 },
  invoiceTotalLabel: { fontFamily: F.extraBold, fontSize: 13, color: '#1A3124' },
  invoiceTotalValue: { fontFamily: F.extraBold, fontSize: 15, color: '#4D8D40' },
  doneBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#4D8D40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: { fontFamily: F.extraBold, color: '#fff', fontSize: 14 },
});
