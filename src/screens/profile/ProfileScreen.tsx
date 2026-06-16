import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Image,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '@/store/auth.store';
import { useAppConfigStore } from '@/store/app-config.store';
import { authApi } from '@/api/auth.api';
import { subscriptionApi } from '@/api/subscription.api';
import { Ionicons } from '@expo/vector-icons';
import { useWishlistStore } from '@/store/wishlist.store';
import { useNotificationStore } from '@/store/notification.store';
import { F } from '@/theme/typography';
import Toast from 'react-native-toast-message';
import { ProfileSkeleton } from '@/components/skeletons/ProfileSkeleton';

function MenuItem({ label, icon, onPress, danger = false, badge, iconColor }: any) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.menuItem}>
      <Ionicons
        name={icon}
        size={22}
        color={iconColor ? iconColor : danger ? '#EF4444' : '#1A3124'}
        style={{ marginRight: 16 }}
      />
      <View style={{ flex: 1 }}>
        <Text
          style={[
            styles.menuText,
            danger && styles.menuTextDanger,
            iconColor && { color: iconColor, fontWeight: '800' },
          ]}>
          {label}
        </Text>
      </View>
      {badge != null && badge > 0 && (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      )}
      <Ionicons name="chevron-forward" size={16} color="#9CA3AF" />
    </TouchableOpacity>
  );
}

export function ProfileScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const clearUser = useAuthStore((s) => s.clearUser);
  const config = useAppConfigStore((s) => s.config);
  const eliteEnabled = !!(config?.eliteSubscriptionEnabled && user?.eliteVerified);
  const wishlistCount = useWishlistStore((s) => s.wishlist.length);
  const [signingOut, setSigningOut] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [activeSub, setActiveSub] = useState<any>(null);
  const [loadingSub, setLoadingSub] = useState(false);
  const notifCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchUnreadCount);

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const handleOpenEditProfile = () => {
    if (user) {
      setEditFirstName(user.firstName || '');
      setEditLastName(user.lastName || '');
      setEditPhone(user.phone || '');
      setEditEmail(user.email || '');
      setIsEditProfileOpen(true);
    }
  };

  const handleSaveProfile = async () => {
    if (!editFirstName.trim() || !editLastName.trim() || !editPhone.trim() || !editEmail.trim()) {
      Alert.alert('Error', 'First name, last name, phone number, and Email ID are required.');
      return;
    }
    if (!user?.email) return;

    // Client-side validations
    if (editEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
        Alert.alert('Error', 'Invalid email format (e.g. name@company.com)');
        return;
      }
      const domain = editEmail.trim().toLowerCase().split('@')[1];
      const blacklisted = ['yopmail.com', 'mailinator.com', 'tempmail.com', 'dispostable.com'];
      if (blacklisted.includes(domain)) {
        Alert.alert('Error', 'Disposable/unsecured email domains are not allowed.');
        return;
      }
    }

    if (editPhone.trim() !== user.phone) {
      const cleaned = editPhone.trim().replace(/\D/g, '');
      if (cleaned.length !== 10) {
        Alert.alert('Error', 'Phone number must contain exactly 10 digits.');
        return;
      }
    }

    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({
        email: editEmail.trim(),
        firstName: editFirstName.trim(),
        lastName: editLastName.trim(),
        phone: editPhone.trim(),
        otp: '',
      } as any);

      if (res.success && res.data) {
        await setUser(res.data);
        setIsEditProfileOpen(false);
        Alert.alert('Success', 'Profile updated successfully!');
      } else {
        Alert.alert('Error', res.message || 'Failed to update profile.');
      }
    } catch (err: any) {
      console.log('Profile update error:', err);
      const msg = err.response?.data?.message || err.message || '';
      Alert.alert('Error', msg || 'Network error. Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleEliteMenuPress = async () => {
    if (eliteEnabled) {
      setLoadingSub(true);
      setIsStatusModalOpen(true);
      try {
        const res = await subscriptionApi.getActive();
        if (res.success && res.data) {
          setActiveSub(res.data);
        }
      } catch (err) {
        console.log('Error fetching active subscription:', err);
      } finally {
        setLoadingSub(false);
      }
    } else {
      setIsUpgradeModalOpen(true);
    }
  };

  // Refresh elite status every time this screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (user?.email) {
        authApi
          .getMe(user.email)
          .then((res: any) => {
            if (res.success && res.data) {
              setUser({ ...user, eliteVerified: res.data.eliteVerified });
            }
          })
          .catch(() => {});
      }
      fetchNotifications();
    }, [user?.email, fetchNotifications])
  );

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of REKORE?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          setSigningOut(true);
          if (user?.email) {
            try {
              await authApi.logout(user.email);
            } catch (err) {
              console.error('Logout error', err);
            }
          }
          await clearUser();
          setSigningOut(false);
        },
      },
    ]);
  };

  if (!user) return <ProfileSkeleton />;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Account Header */}
      <View style={styles.blueHeader}>
        <View style={styles.headerTop}>
          <Text style={styles.headerTitle}>My Account</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Messages')}>
            <Ionicons name="notifications-outline" size={24} color="#fff" />
            {notifCount > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -8,
                  backgroundColor: '#F43F5E',
                  borderRadius: 8,
                  minWidth: 16,
                  height: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 3,
                  borderWidth: 1.5,
                  borderColor: '#4D8D40',
                }}>
                <Text style={{ color: '#fff', fontSize: 9, fontWeight: '900' }}>
                  {notifCount > 99 ? '99+' : notifCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user.firstName || '?').charAt(0)}</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={styles.userName}>
              {user.firstName} {user.lastName}
            </Text>
            <Text style={styles.userEmail}>{user.email}</Text>
          </View>
          <TouchableOpacity style={styles.editIcon} onPress={handleOpenEditProfile}>
            <Ionicons name="pencil" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 90 }}>
        {/* Elite Badge */}
        {eliteEnabled ? (
          <View style={styles.eliteBanner}>
            <Ionicons name="diamond" size={18} color="#1A3124" />
            <Text style={styles.eliteBannerText}>Elite Verified Member</Text>
            <View style={styles.elitePill}>
              <Text style={styles.elitePillText}>ACTIVE</Text>
            </View>
          </View>
        ) : (
          <View style={styles.standardBannerContainer}>
            <View style={styles.standardBanner}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#4D8D40" />
              <Text style={styles.standardBannerText}>Standard Trade Member</Text>
            </View>
            {config?.eliteSubscriptionEnabled && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIsUpgradeModalOpen(true)}
                style={styles.profileUpgradeBtn}>
                <Ionicons name="star" size={14} color="#FFF" style={{ marginRight: 6 }} />
                <Text style={styles.profileUpgradeBtnText}>Upgrade to Elite</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Quick Links Row */}
        <View style={styles.quickLinks}>
          <TouchableOpacity style={styles.qLink} onPress={() => navigation.navigate('Orders')}>
            <View style={[styles.qIconBox, { backgroundColor: '#F5F8EC' }]}>
              <Ionicons name="cube-outline" size={24} color="#4D8D40" />
            </View>
            <Text style={styles.qText}>Orders</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.qLink} onPress={() => navigation.navigate('Wishlist')}>
            <View style={[styles.qIconBox, { backgroundColor: '#FFF1F2' }]}>
              <Ionicons name="heart" size={24} color="#F43F5E" />
              {wishlistCount > 0 && (
                <View style={styles.quickBadge}>
                  <Text style={styles.quickBadgeText}>{wishlistCount}</Text>
                </View>
              )}
            </View>
            <Text style={styles.qText}>Wishlist</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.qLink}>
            <View style={[styles.qIconBox, { backgroundColor: '#FFF7ED' }]}>
              <Ionicons name="headset-outline" size={24} color="#F97316" />
            </View>
            <Text style={styles.qText}>Help</Text>
          </TouchableOpacity>
        </View>

        {/* List Links */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Settings</Text>
          <View style={styles.menuBox}>
            <MenuItem
              label="My Inventory"
              icon="pricetags-outline"
              onPress={() => navigation.navigate('MyListings')}
            />
            <MenuItem
              label="Order History"
              icon="receipt-outline"
              onPress={() => navigation.navigate('Orders')}
            />
            <MenuItem
              label="Addresses"
              icon="location-outline"
              onPress={() => navigation.navigate('AddressEdit')}
            />
            {config?.eliteSubscriptionEnabled && (
              <MenuItem
                label={eliteEnabled ? 'Elite Membership' : 'Upgrade to Elite'}
                icon={eliteEnabled ? 'ribbon' : 'ribbon-outline'}
                onPress={handleEliteMenuPress}
                iconColor={eliteEnabled ? '#1A3124' : '#4D8D40'}
              />
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>More Info</Text>
          <View style={styles.menuBox}>
            <MenuItem label="Privacy Policy" icon="shield-checkmark-outline" />
            <MenuItem
              label="About Rekore"
              icon="information-circle-outline"
              onPress={() => {
                Alert.alert(
                  'About REKORE',
                  "REKORE is India's leading circular trade infrastructure, built for factories, recyclers, and material traders to buy and sell verified surplus with confidence.\n\nOur Promises:\n\n" +
                    '• Verified Supplier Network:\nEvery seller profile goes through a trust and identity review before going live.\n\n' +
                    '• Transparent Pricing:\nNegotiable and fixed-price listings are presented cleanly with comparable detail.\n\n' +
                    '• Pan-India Movement:\nPickup coordination and assisted logistics keep procurement teams moving quickly.\n\n' +
                    '• Marketplace Support:\nRekore helps factories, aggregators, and recyclers close the loop with confidence.\n\n' +
                    'Website: https://rekore.sholas.io/',
                  [
                    {
                      text: 'Visit Website',
                      onPress: () => Linking.openURL('https://rekore.sholas.io/'),
                    },
                    { text: 'OK' },
                  ]
                );
              }}
            />
            <MenuItem
              label="Sign Out"
              icon="log-out-outline"
              onPress={handleSignOut}
              iconColor="#4D8D40"
            />
          </View>
        </View>

        <Text style={styles.version}>Version 1.0.1 (India)</Text>
      </ScrollView>

      {/* ── Elite Benefits Modal ──────────────────────────────────────── */}
      <Modal
        visible={isUpgradeModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsUpgradeModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upgrade to Rekore Elite</Text>
              <TouchableOpacity onPress={() => setIsUpgradeModalOpen(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              {
                "Maximize your trade credibility, visibility, and transactions with Rekore's premium tier."
              }
            </Text>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 220, marginBottom: 20 }}>
              <View style={styles.benefitsContainer}>
                <View style={styles.benefitRow}>
                  <Ionicons name="star" size={16} color="#4D8D40" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.benefitTitle}>Gold Verified Badge</Text>
                    <Text style={styles.benefitDesc}>
                      Elite Crown badge displayed next to all your listings and profile.
                    </Text>
                  </View>
                </View>

                <View style={styles.benefitRow}>
                  <Ionicons name="trending-up" size={16} color="#4D8D40" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.benefitTitle}>3x Search Boost</Text>
                    <Text style={styles.benefitDesc}>
                      Your materials are pinned at the top of buyer searches for maximum visibility.
                    </Text>
                  </View>
                </View>

                <View style={styles.benefitRow}>
                  <Ionicons name="shield-checkmark" size={16} color="#4D8D40" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.benefitTitle}>Zero Trade Fees</Text>
                    <Text style={styles.benefitDesc}>
                      Pay absolutely ₹0 commission or listing charges on any material transaction.
                    </Text>
                  </View>
                </View>

                <View style={styles.benefitRow}>
                  <Ionicons name="mail" size={16} color="#4D8D40" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.benefitTitle}>Premium Direct Leads</Text>
                    <Text style={styles.benefitDesc}>
                      Receive immediate SMS and email alerts for matches in raw material demand.
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>

            <View style={styles.plansGrid}>
              <View style={styles.planCard}>
                <Text style={styles.planLabel}>Monthly</Text>
                <Text style={styles.planPrice}>
                  ₹999<Text style={styles.planPriceUnit}>/mo</Text>
                </Text>
                <Text style={styles.planPriceGst}>+18% GST (₹1,178.82)</Text>
                <TouchableOpacity
                  onPress={() => {
                    setIsUpgradeModalOpen(false);
                    navigation.navigate('SubscriptionCheckout', { plan: 'monthly' });
                  }}
                  style={styles.planSelectBtn}>
                  <Text style={styles.planSelectBtnText}>Select</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.planCard, styles.planCardBest]}>
                <View style={styles.bestTag}>
                  <Text style={styles.bestTagText}>SAVE 33%</Text>
                </View>
                <Text style={styles.planLabel}>Yearly</Text>
                <Text style={styles.planPrice}>
                  ₹7,999<Text style={styles.planPriceUnit}>/yr</Text>
                </Text>
                <Text style={styles.planPriceGst}>+18% GST (₹9,438.82)</Text>
                <TouchableOpacity
                  onPress={() => {
                    setIsUpgradeModalOpen(false);
                    navigation.navigate('SubscriptionCheckout', { plan: 'yearly' });
                  }}
                  style={[styles.planSelectBtn, styles.planSelectBtnBest]}>
                  <Text style={[styles.planSelectBtnText, styles.planSelectBtnBestText]}>
                    Select
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Elite Status / Active Membership Modal ───────────────────────── */}
      <Modal
        visible={isStatusModalOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsStatusModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="ribbon" size={24} color="#1A3124" />
                <Text style={styles.modalTitle}>Elite Membership</Text>
              </View>
              <TouchableOpacity onPress={() => setIsStatusModalOpen(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>

            {loadingSub ? (
              <View style={{ paddingVertical: 40, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color="#4D8D40" />
                <Text style={{ marginTop: 12, color: '#4D8D40', fontSize: 13, fontWeight: '600' }}>
                  Fetching active subscription...
                </Text>
              </View>
            ) : activeSub ? (
              <View>
                <Text style={styles.modalSubtitle}>
                  Your premium trade status is active. You are currently enjoying all Rekore Elite
                  advantages.
                </Text>

                {/* Billing Summary Box */}
                <View style={styles.statusInvoiceBox}>
                  <View style={styles.statusInvoiceHeader}>
                    <Ionicons name="receipt-outline" size={15} color="#1A3124" />
                    <Text style={styles.statusInvoiceHeaderTitle}>Active Subscription Details</Text>
                  </View>
                  <View style={styles.statusInvoiceBody}>
                    <View style={styles.statusInvoiceRow}>
                      <Text style={styles.statusInvoiceLabel}>Plan Tier</Text>
                      <Text style={styles.statusInvoiceValue}>
                        {activeSub.planType === 'YEARLY' ? 'Yearly Premium' : 'Monthly Basic'}
                      </Text>
                    </View>
                    <View style={styles.statusInvoiceRow}>
                      <Text style={styles.statusInvoiceLabel}>Validity Period</Text>
                      <Text style={styles.statusInvoiceValue}>
                        {new Date(activeSub.startDate).toLocaleDateString()} -{' '}
                        {new Date(activeSub.endDate).toLocaleDateString()}
                      </Text>
                    </View>
                    <View style={styles.statusInvoiceRow}>
                      <Text style={styles.statusInvoiceLabel}>Payment Ref</Text>
                      <Text style={styles.statusInvoiceValueMono}>{activeSub.paymentId}</Text>
                    </View>
                    <View
                      style={[
                        styles.statusInvoiceRow,
                        {
                          borderTopWidth: 1,
                          borderTopColor: '#E5EDC4',
                          paddingTop: 10,
                          marginTop: 4,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.statusInvoiceLabel,
                          { color: '#1A3124', fontWeight: '700' },
                        ]}>
                        Amount Paid
                      </Text>
                      <Text
                        style={[
                          styles.statusInvoiceValue,
                          { color: '#4D8D40', fontWeight: '900' },
                        ]}>
                        ₹{activeSub.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Benefits List Re-iteration */}
                <View style={[styles.benefitsContainer, { marginTop: 8, maxHeight: 180 }]}>
                  <ScrollView showsVerticalScrollIndicator={false}>
                    <View style={styles.statusBenefitRow}>
                      <Ionicons name="checkmark-circle" size={16} color="#4D8D40" />
                      <Text style={styles.statusBenefitText}>
                        Gold Verified Crown Badge on profile/listings
                      </Text>
                    </View>
                    <View style={styles.statusBenefitRow}>
                      <Ionicons name="checkmark-circle" size={16} color="#4D8D40" />
                      <Text style={styles.statusBenefitText}>
                        3x Priority Search and Listing Boost active
                      </Text>
                    </View>
                    <View style={styles.statusBenefitRow}>
                      <Ionicons name="checkmark-circle" size={16} color="#4D8D40" />
                      <Text style={styles.statusBenefitText}>
                        ₹0 Listing & Trade Transaction Commission Fees
                      </Text>
                    </View>
                    <View style={styles.statusBenefitRow}>
                      <Ionicons name="checkmark-circle" size={16} color="#4D8D40" />
                      <Text style={styles.statusBenefitText}>
                        Premium Real-time Demand Leads via SMS & Email
                      </Text>
                    </View>
                  </ScrollView>
                </View>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setIsStatusModalOpen(false)}
                  style={styles.statusCloseBtn}>
                  <Text style={styles.statusCloseBtnText}>Awesome, Thanks!</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ paddingVertical: 32, alignItems: 'center' }}>
                <Ionicons name="alert-circle-outline" size={40} color="#EF4444" />
                <Text style={{ marginTop: 12, color: '#EF4444', fontWeight: '800', fontSize: 14 }}>
                  Could not load subscription details
                </Text>
                <TouchableOpacity
                  style={{
                    marginTop: 16,
                    backgroundColor: '#F5F8EC',
                    paddingHorizontal: 16,
                    paddingVertical: 8,
                    borderRadius: 8,
                  }}
                  onPress={handleEliteMenuPress}>
                  <Text style={{ color: '#1A3124', fontWeight: '800', fontSize: 12 }}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* ── Edit Profile Modal ──────────────────────────────────────── */}
      <Modal
        visible={isEditProfileOpen}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditProfileOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Edit Profile</Text>
                <TouchableOpacity onPress={() => setIsEditProfileOpen(false)}>
                  <Ionicons name="close" size={24} color="#1A3124" />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
                keyboardShouldPersistTaps="handled">
                {/* First Name */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>First Name</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      value={editFirstName}
                      onChangeText={setEditFirstName}
                      placeholder="Enter first name"
                      placeholderTextColor="#4D8D40"
                      style={styles.input}
                    />
                  </View>
                </View>

                {/* Last Name */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Last Name</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      value={editLastName}
                      onChangeText={setEditLastName}
                      placeholder="Enter last name"
                      placeholderTextColor="#4D8D40"
                      style={styles.input}
                    />
                  </View>
                </View>

                {/* Phone */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Phone Number</Text>
                  <View style={styles.inputBox}>
                    <TextInput
                      value={editPhone}
                      onChangeText={(val) => setEditPhone(val.replace(/\D/g, '').slice(0, 10))}
                      placeholder="Enter phone number"
                      placeholderTextColor="#4D8D40"
                      keyboardType="phone-pad"
                      style={styles.input}
                      maxLength={10}
                    />
                  </View>
                </View>

                {/* Gmail / Email ID */}
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Gmail / Email ID</Text>
                  <View style={styles.inputBox}>
                    <Ionicons
                      name="mail-outline"
                      size={16}
                      color="#94A3B8"
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      value={editEmail}
                      onChangeText={setEditEmail}
                      placeholder="Enter email/Gmail ID"
                      placeholderTextColor="#4D8D40"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={styles.input}
                    />
                  </View>
                </View>

                {/* Save Button */}
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={() => handleSaveProfile()}
                  disabled={savingProfile}
                  activeOpacity={0.8}>
                  {savingProfile ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <View style={styles.btnContent}>
                      <Ionicons
                        name="save-outline"
                        size={18}
                        color="#fff"
                        style={{ marginRight: 6 }}
                      />
                      <Text style={styles.saveBtnText}>Save Changes</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  blueHeader: {
    backgroundColor: '#1A3124',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  userCard: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: '800' },
  userName: { color: '#fff', fontSize: 18, fontWeight: '700' },
  userEmail: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  editIcon: { padding: 8 },
  quickLinks: {
    flexDirection: 'row',
    backgroundColor: '#E5EDC4',
    paddingVertical: 20,
    marginBottom: 10,
    elevation: 1,
  },
  qLink: { flex: 1, alignItems: 'center' },
  qIconBox: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  qText: { fontSize: 12, fontWeight: '600', color: '#1A3124' },
  section: { marginTop: 10 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginLeft: 20,
    marginBottom: 12,
  },
  menuBox: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E5EDC4',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDC4',
  },
  menuText: { fontSize: 15, fontWeight: '500', color: '#212121' },
  menuTextDanger: { color: '#EF4444' },
  version: {
    textAlign: 'center',
    marginTop: 40,
    color: '#4D8D40',
    fontSize: 12,
    fontWeight: '600',
  },
  menuBadge: {
    backgroundColor: '#F43F5E',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    marginRight: 8,
  },
  menuBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  quickBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#F43F5E',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#fff',
  },
  quickBadgeText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  eliteBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#C0D44C',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDC4',
    gap: 10,
  },
  eliteBannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#1A3124',
    fontFamily: 'Roboto_700Bold',
  },
  elitePill: {
    backgroundColor: '#4D8D40',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  elitePillText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  standardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E5EDC4',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#C0D44C',
    gap: 10,
  },
  standardBannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#4D8D40',
  },
  standardBannerContainer: {
    backgroundColor: '#E5EDC4',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#C0D44C',
  },
  profileUpgradeBtn: {
    marginHorizontal: 20,
    marginTop: 4,
    backgroundColor: '#4D8D40',
    borderRadius: 12,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileUpgradeBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A3124',
    letterSpacing: -0.5,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#4D8D40',
    lineHeight: 18,
    marginBottom: 20,
  },
  benefitsContainer: {
    gap: 12,
    marginBottom: 28,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E5EDC4',
    borderColor: '#C0D44C',
    borderWidth: 1,
    padding: 12,
    borderRadius: 14,
    gap: 10,
    marginBottom: 8,
  },
  benefitTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#4D8D40',
  },
  benefitDesc: {
    fontSize: 11,
    color: '#4D8D40',
    lineHeight: 15,
    marginTop: 2,
  },
  plansGrid: {
    flexDirection: 'row',
    gap: 12,
    overflow: 'visible',
  },
  planCard: {
    flex: 1,
    borderColor: '#4D8D40',
    borderWidth: 1.5,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    backgroundColor: '#E5EDC4',
    gap: 10,
    overflow: 'visible',
  },
  planCardBest: {
    borderColor: '#C0D44C',
    backgroundColor: '#E5EDC4',
  },
  bestTag: {
    position: 'absolute',
    top: -10,
    backgroundColor: '#4D8D40',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  bestTagText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '900',
  },
  planLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4D8D40',
    textTransform: 'uppercase',
  },
  planPrice: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A3124',
  },
  planPriceUnit: {
    fontSize: 11,
    color: '#4D8D40',
    fontWeight: '600',
  },
  planPriceGst: {
    fontSize: 8,
    color: '#4D8D40',
    fontWeight: '600',
    marginTop: 2,
  },
  planSelectBtn: {
    width: '100%',
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderColor: '#4D8D40',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  planSelectBtnBest: {
    backgroundColor: '#4D8D40',
    borderColor: '#4D8D40',
  },
  planSelectBtnText: {
    color: '#4D8D40',
    fontSize: 10,
    fontWeight: '800',
  },
  planSelectBtnBestText: {
    color: '#fff',
  },

  /* ── Elite Status Modal Styles ───────────────────────────────── */
  statusInvoiceBox: {
    backgroundColor: '#E5EDC4',
    borderWidth: 1,
    borderColor: '#C0D44C',
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
  },
  statusInvoiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#C0D44C',
    paddingBottom: 10,
    marginBottom: 12,
  },
  statusInvoiceHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1A3124',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontFamily: 'Roboto_700Bold',
  },
  statusInvoiceBody: {
    gap: 10,
  },
  statusInvoiceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusInvoiceLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1A3124',
  },
  statusInvoiceValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A3124',
  },
  statusInvoiceValueMono: {
    fontSize: 11,
    fontWeight: '500',
    color: '#1A3124',
    fontFamily: undefined, // uses default monospace-like rendering
  },
  statusBenefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  statusBenefitText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#4D8D40',
  },
  statusCloseBtn: {
    backgroundColor: '#4D8D40',
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    shadowColor: '#4D8D40',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  statusCloseBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '800',
  },
  saveBtn: {
    backgroundColor: '#4D8D40',
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A3124',
    marginBottom: 6,
  },
  inputBox: {
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4D8D40',
    backgroundColor: '#E5EDC4',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#1A3124',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
