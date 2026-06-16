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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/store/auth.store';
import { authApi } from '@/api/auth.api';
import { Ionicons } from '@expo/vector-icons';
import { F } from '@/theme/typography';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';

export function AddressEditScreen({ navigation }: any) {
  const user = useAuthStore((s) => s.user);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [zipCode, setZipCode] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadAddress = async () => {
      if (!user?.email) {
        setLoading(false);
        return;
      }
      try {
        // Try local storage first to display immediately
        const localData = await AsyncStorage.getItem('default_shipping_inputs');
        if (localData) {
          const parsed = JSON.parse(localData);
          setFullName(parsed.fullName || '');
          setPhone(parsed.phone || '');
          setAddress(parsed.address || '');
          setCity(parsed.city || '');
          setState(parsed.state || '');
          setZipCode(parsed.zipCode || '');
        }

        // Fetch fresh from backend
        const res = await authApi.getAddress(user.email);
        if (res.success && res.data && res.data.fullName) {
          setFullName(res.data.fullName || '');
          setPhone(res.data.phone || '');
          setAddress(res.data.address || '');
          setCity(res.data.city || '');
          setState(res.data.state || '');
          setZipCode(res.data.zipCode || '');

          // Update local cache
          const addressData = {
            fullName: res.data.fullName || '',
            email: res.data.email || user.email,
            phone: res.data.phone || '',
            address: res.data.address || '',
            city: res.data.city || '',
            state: res.data.state || '',
            zipCode: res.data.zipCode || '',
          };
          await AsyncStorage.setItem('default_shipping_inputs', JSON.stringify(addressData));
        }
      } catch (error) {
        console.error('Error loading address:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAddress();
  }, [user]);

  const handleSave = async () => {
    if (
      !fullName.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !state.trim() ||
      !zipCode.trim()
    ) {
      Toast.show({ type: 'error', text1: 'All fields are required' });
      return;
    }

    if (!user?.email) {
      Toast.show({ type: 'error', text1: 'User email not found. Please log in again.' });
      return;
    }

    setSaving(true);
    const addressData = {
      email: user.email,
      fullName: fullName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      city: city.trim(),
      state: state.trim(),
      zipCode: zipCode.trim(),
    };

    try {
      // Save to backend
      const res = await authApi.saveAddress(addressData);
      if (res.success) {
        // Update local AsyncStorage cache
        await AsyncStorage.setItem('default_shipping_inputs', JSON.stringify(addressData));
        Toast.show({ type: 'success', text1: 'Address saved successfully!' });
        setTimeout(() => {
          navigation.goBack();
        }, 1000);
      } else {
        Toast.show({ type: 'error', text1: res.message || 'Failed to save address' });
      }
    } catch (error) {
      console.error('Error saving address:', error);
      Toast.show({ type: 'error', text1: 'Network error. Failed to save address.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#E5EDC4" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Default Address</Text>
      </View>

      {loading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color="#4D8D40" />
          <Text style={styles.loadingText}>Fetching your address...</Text>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled">
            <View style={styles.card}>
              <Text style={styles.cardSubtitle}>
                This address is synchronized with your web and mobile profiles for faster checkout.
              </Text>

              {/* Full Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Full Name</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="person-outline" size={18} color="#4D8D40" style={{ marginRight: 8 }} />
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Enter full name"
                    placeholderTextColor="#4D8D40"
                    style={styles.input}
                  />
                </View>
              </View>

              {/* Phone */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="call-outline" size={18} color="#4D8D40" style={{ marginRight: 8 }} />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="Enter phone number"
                    placeholderTextColor="#4D8D40"
                    keyboardType="phone-pad"
                    style={styles.input}
                  />
                </View>
              </View>

              {/* Street Address */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Street Address</Text>
                <View
                  style={[
                    styles.inputBox,
                    { height: 75, alignItems: 'flex-start', paddingTop: 10 },
                  ]}>
                  <Ionicons name="home-outline" size={18} color="#4D8D40" style={{ marginRight: 8, marginTop: 2 }} />
                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    placeholder="House number, street, area details"
                    placeholderTextColor="#4D8D40"
                    multiline
                    numberOfLines={3}
                    style={[styles.input, { height: '100%', textAlignVertical: 'top' }]}
                  />
                </View>
              </View>

              {/* City */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>City</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="business-outline" size={18} color="#4D8D40" style={{ marginRight: 8 }} />
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="Enter city"
                    placeholderTextColor="#4D8D40"
                    style={styles.input}
                  />
                </View>
              </View>

              {/* State */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>State</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="map-outline" size={18} color="#4D8D40" style={{ marginRight: 8 }} />
                  <TextInput
                    value={state}
                    onChangeText={setState}
                    placeholder="Enter state"
                    placeholderTextColor="#4D8D40"
                    style={styles.input}
                  />
                </View>
              </View>

              {/* ZIP Code */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>ZIP Code</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="mail-outline" size={18} color="#4D8D40" style={{ marginRight: 8 }} />
                  <TextInput
                    value={zipCode}
                    onChangeText={setZipCode}
                    placeholder="Enter 6-digit ZIP code"
                    placeholderTextColor="#4D8D40"
                    keyboardType="number-pad"
                    maxLength={6}
                    style={styles.input}
                  />
                </View>
              </View>

              {/* Save Button */}
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.8}>
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <View style={styles.btnContent}>
                    <Ionicons
                      name="save-outline"
                      size={18}
                      color="#fff"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.primaryBtnText}>Save Address</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4D8D40',
    marginRight: 12,
  },
  headerTitle: { fontSize: 20, fontFamily: F.bold, color: '#1A3124' },
  loaderBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontFamily: F.medium, color: '#1A3124', marginTop: 12, fontSize: 15 },
  scrollContent: { padding: 16, paddingBottom: 120 },
  card: {
    backgroundColor: '#F5F8EC',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#4D8D40',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardSubtitle: {
    fontFamily: F.regular,
    fontSize: 13,
    color: '#1A3124',
    marginBottom: 20,
    lineHeight: 18,
  },
  fieldGroup: { marginBottom: 16 },
  label: { fontFamily: F.semiBold, fontSize: 13, color: '#1A3124', marginBottom: 6 },
  inputBox: {
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4D8D40',
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: { flex: 1, fontFamily: F.regular, fontSize: 14, color: '#1A3124' },
  primaryBtn: {
    backgroundColor: '#4D8D40',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  btnContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontFamily: F.bold, color: '#fff', fontSize: 15 },
});
