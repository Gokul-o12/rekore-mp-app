import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  Modal,
  FlatList,
  ActivityIndicator,
  Image,
  StatusBar,
  StyleSheet,
  InteractionManager,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import * as Location from 'expo-location';
import MapView from 'react-native-maps';
import { listingsApi } from '@/api/listings.api';
import { masterDataApi } from '@/api/masterdata.api';
import { uploadApi } from '@/api/upload.api';
import { formatImageUrl } from '../../utils/image';
import { useAuthStore } from '@/store/auth.store';
import type { MasterData } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { F } from '@/theme/typography';

const DRAFT_KEY = 'rekore-listing-draft';

export function CreateListingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const editingListing = route.params?.listing;

  const [title, setTitle] = useState(editingListing?.title || '');
  const [description, setDescription] = useState(editingListing?.description || '');
  const [price, setPrice] = useState(editingListing?.price?.toString() || '');
  const [weight, setWeight] = useState(editingListing?.weight?.toString() || '');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'tonnes'>(editingListing?.weightUnit || 'kg');
  const [negotiable, setNegotiable] = useState(editingListing?.negotiable || false);

  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');

  const [states, setStates] = useState<MasterData[]>([]);
  const [cities, setCities] = useState<MasterData[]>([]);
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [cityModalVisible, setCityModalVisible] = useState(false);

  const [contactPhone, setContactPhone] = useState(editingListing?.contactPhone || '');
  const [contactEmail, setContactEmail] = useState(editingListing?.contactEmail || '');
  const [wasteCategory, setWasteCategory] = useState(editingListing?.wasteCategory || '');
  const [wasteSubcategory, setWasteSubcategory] = useState(editingListing?.wasteSubcategory || '');
  const [images, setImages] = useState<string[]>(editingListing?.imageUrls || []);
  const [isUploadingPhotos, setIsUploadingPhotos] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unitDropdownVisible, setUnitDropdownVisible] = useState(false);

  // Location preference and states
  const [locationPreference, setLocationPreference] = useState<'MANUAL' | 'GPS'>('MANUAL');
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [loadingCurrentLocation, setLoadingCurrentLocation] = useState(false);
  const [mapRegion, setMapRegion] = useState({
    latitude: 20.5937,
    longitude: 78.9629,
    latitudeDelta: 12,
    longitudeDelta: 12,
  });
  const [mapPinCoords, setMapPinCoords] = useState<{ latitude: number; longitude: number } | null>(
    null
  );

  const handleReverseGeocode = async (latitude: number, longitude: number) => {
    try {
      const geocoded = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (geocoded && geocoded.length > 0) {
        const item = geocoded[0];

        // Auto-match state
        const matchedState = states.find(
          (s) =>
            s.value.toLowerCase() === item.region?.toLowerCase() ||
            item.region?.toLowerCase().includes(s.value.toLowerCase()) ||
            s.value.toLowerCase().includes(item.region?.toLowerCase() || '')
        );

        // Construct comprehensive detailed address including city and state
        const streetDetails = [
          item.name,
          item.streetNumber ? `${item.streetNumber} ${item.street}` : item.street,
          item.district,
          item.city || item.subregion,
          item.region,
          item.postalCode,
        ]
          .filter(Boolean)
          .join(', ');

        setAddress(streetDetails || 'Selected Location');

        if (matchedState) {
          setState(matchedState.code);

          // Filter matching cities under the matched state
          const stateCities = cities.filter((c) => c.parentCode === matchedState.code);
          const matchedCity = stateCities.find(
            (c) =>
              c.value.toLowerCase() === item.city?.toLowerCase() ||
              c.value.toLowerCase() === item.subregion?.toLowerCase() ||
              c.value.toLowerCase() === item.district?.toLowerCase() ||
              item.city?.toLowerCase().includes(c.value.toLowerCase()) ||
              item.subregion?.toLowerCase().includes(c.value.toLowerCase()) ||
              c.value.toLowerCase().includes(item.city?.toLowerCase() || '')
          );

          if (matchedCity) {
            setCity(matchedCity.code);
          } else {
            setCity('');
          }
        } else {
          setState('');
          setCity('');
        }

        Toast.show({
          type: 'success',
          text1: 'Location resolved!',
          text2: `${item.city || item.subregion || item.district || ''}, ${item.region || ''}`,
        });
      }
    } catch (err: any) {
      console.log('Reverse Geocode Error:', err);
      Toast.show({
        type: 'error',
        text1: 'Reverse geocoding failed',
        text2: 'Could not resolve address details.',
      });
    }
  };

  const handleUseCurrentLocation = async () => {
    setLoadingCurrentLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Permission denied',
          text2: 'Foreground location access is required.',
        });
        return;
      }

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;

      await handleReverseGeocode(latitude, longitude);
      setLocationPreference('GPS');
    } catch (e: any) {
      console.log('Current Location Error:', e);
      Toast.show({
        type: 'error',
        text1: 'Failed to get location',
        text2: e.message || 'Please try manual selection.',
      });
    } finally {
      setLoadingCurrentLocation(false);
    }
  };

  const handleOpenMapPicker = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({
          type: 'error',
          text1: 'Permission denied',
          text2: 'Foreground location access is required.',
        });
        return;
      }

      setLoadingCurrentLocation(true);
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;
      setMapRegion({
        latitude,
        longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
      setMapPinCoords({ latitude, longitude });
      setMapModalVisible(true);
    } catch (e) {
      setMapRegion({
        latitude: 20.5937,
        longitude: 78.9629,
        latitudeDelta: 12,
        longitudeDelta: 12,
      });
      setMapPinCoords({ latitude: 20.5937, longitude: 78.9629 });
      setMapModalVisible(true);
    } finally {
      setLoadingCurrentLocation(false);
    }
  };

  const handleConfirmMapLocation = async () => {
    if (mapPinCoords) {
      setMapModalVisible(false);
      setLoadingCurrentLocation(true);
      await handleReverseGeocode(mapPinCoords.latitude, mapPinCoords.longitude);
      setLocationPreference('GPS');
      setLoadingCurrentLocation(false);
    }
  };

  // New Major Categories States
  const [majorCategory, setMajorCategory] = useState<
    'WASTE' | 'PRODUCTS' | 'MACHINARIES' | 'SERVICE'
  >(
    editingListing?.wasteCategory === 'PRODUCTS' ||
      editingListing?.wasteCategory === 'MACHINARIES' ||
      editingListing?.wasteCategory === 'SERVICE'
      ? (editingListing.wasteCategory as any)
      : 'WASTE'
  );
  const [productType, setProductType] = useState(
    editingListing?.wasteSubcategory || 'ORGANIC_MANURE'
  );
  const [machineryCategory, setMachineryCategory] = useState('RECYCLING_MACHINE');
  const [machineName, setMachineName] = useState(editingListing?.wasteSubcategory || '');
  const [serviceType, setServiceType] = useState(
    editingListing?.wasteSubcategory || 'CONSULTING_AWARENESS'
  );

  // Modals for selection in mobile
  const [majorCatModalVisible, setMajorCatModalVisible] = useState(false);
  const [productTypeModalVisible, setProductTypeModalVisible] = useState(false);
  const [machineryCatModalVisible, setMachineryCatModalVisible] = useState(false);
  const [serviceTypeModalVisible, setServiceTypeModalVisible] = useState(false);

  const [wasteCatModalVisible, setWasteCatModalVisible] = useState(false);
  const [wasteSubModalVisible, setWasteSubModalVisible] = useState(false);
  const [imagePickerModalVisible, setImagePickerModalVisible] = useState(false);
  const [wasteCategories, setWasteCategories] = useState<MasterData[]>([]);
  const [wasteSubcategories, setWasteSubcategories] = useState<MasterData[]>([]);
  const [loadingWaste, setLoadingWaste] = useState(false);

  const [showReview, setShowReview] = useState(false);

  // ──── Draft Persistence (survives Android activity kills) ────
  const saveDraft = useCallback(async () => {
    try {
      const draft = {
        title,
        description,
        price,
        weight,
        weightUnit,
        negotiable,
        state,
        city,
        address,
        contactPhone,
        contactEmail,
        wasteCategory,
        wasteSubcategory,
        images,
        majorCategory,
        productType,
        machineryCategory,
        machineName,
        serviceType,
        savedAt: Date.now(),
      };
      await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch (e) {
      console.log('Draft save error:', e);
    }
  }, [
    title,
    description,
    price,
    weight,
    weightUnit,
    negotiable,
    state,
    city,
    address,
    contactPhone,
    contactEmail,
    wasteCategory,
    wasteSubcategory,
    images,
    majorCategory,
    productType,
    machineryCategory,
    machineName,
    serviceType,
  ]);

  const clearDraft = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(DRAFT_KEY);
    } catch {}
  }, []);

  const restoreDraft = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      // Only restore drafts less than 24 hours old
      if (d.savedAt && Date.now() - d.savedAt > 24 * 60 * 60 * 1000) {
        await AsyncStorage.removeItem(DRAFT_KEY);
        return;
      }
      if (d.title) setTitle(d.title);
      if (d.description) setDescription(d.description);
      if (d.price) setPrice(d.price);
      if (d.weight) setWeight(d.weight);
      if (d.weightUnit) setWeightUnit(d.weightUnit);
      if (d.negotiable !== undefined) setNegotiable(d.negotiable);
      if (d.state) setState(d.state);
      if (d.city) setCity(d.city);
      if (d.address) setAddress(d.address);
      if (d.contactPhone) setContactPhone(d.contactPhone);
      if (d.contactEmail) setContactEmail(d.contactEmail);
      if (d.wasteCategory) setWasteCategory(d.wasteCategory);
      if (d.wasteSubcategory) setWasteSubcategory(d.wasteSubcategory);
      if (d.images?.length) setImages(d.images);
      if (d.majorCategory) setMajorCategory(d.majorCategory);
      if (d.productType) setProductType(d.productType);
      if (d.machineryCategory) setMachineryCategory(d.machineryCategory);
      if (d.machineName) setMachineName(d.machineName);
      if (d.serviceType) setServiceType(d.serviceType);
      Toast.show({
        type: 'info',
        text1: 'Draft restored',
        text2: 'Your previous form data was recovered',
        visibilityTime: 2500,
      });
    } catch (e) {
      console.log('Draft restore error:', e);
    }
  }, []);
  // ──── End Draft Persistence ────

  const fetchWasteData = useCallback(async () => {
    setLoadingWaste(true);
    try {
      const [catRes, subRes, statesRes, citiesRes] = await Promise.all([
        masterDataApi.getByType('WASTE_CATEGORY'),
        masterDataApi.getByType('WASTE_SUBCATEGORY'),
        masterDataApi.getByType('STATE'),
        masterDataApi.getByType('CITY'),
      ]);
      if (catRes.success && catRes.data) setWasteCategories(catRes.data);
      if (subRes.success && subRes.data) setWasteSubcategories(subRes.data);
      if (statesRes.success && statesRes.data) setStates(statesRes.data);
      if (citiesRes.success && citiesRes.data) setCities(citiesRes.data);
    } catch (e) {
      console.log('Fetch Waste Data Error:', e);
    } finally {
      setLoadingWaste(false);
    }
  }, []);

  useEffect(() => {
    // Restore any saved draft first (survives app kills by Android OS)
    restoreDraft();
    fetchWasteData();
  }, [fetchWasteData, restoreDraft]);

  // Auto-save draft on changes
  useEffect(() => {
    if (!editingListing) {
      const timeout = setTimeout(saveDraft, 2000);
      return () => clearTimeout(timeout);
    }
  }, [saveDraft, editingListing]);

  const resizeImage = async (uri: string): Promise<string> => {
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 800 } }],
        { compress: 0.65, format: ImageManipulator.SaveFormat.JPEG }
      );
      return manipResult.uri;
    } catch (error) {
      console.log('Error resizing image, using original:', error);
      return uri;
    }
  };

  const uploadPickedImages = async (uris: string[]) => {
    setIsUploadingPhotos(true);
    // Add local URIs to images state immediately for instant preview feedback
    setImages((prev) => [...prev, ...uris].slice(0, 5));

    try {
      const uploaded: { local: string; server: string }[] = [];
      for (const uri of uris) {
        try {
          const res = await uploadApi.uploadImage(uri);
          uploaded.push({ local: uri, server: res });
        } catch (e) {
          console.log('Failed to upload single image:', uri, e);
        }
      }

      // Swap the local URIs with the server URIs in state
      setImages((prev) => {
        return prev.map((img) => {
          const match = uploaded.find((u) => u.local === img);
          return match ? match.server : img;
        });
      });

      const failedCount = uris.length - uploaded.length;
      if (failedCount > 0) {
        // Remove failed local URIs from images
        setImages((prev) =>
          prev.filter((img) => !uris.includes(img) || uploaded.some((u) => u.server === img))
        );
        Toast.show({ type: 'error', text1: `${failedCount} image(s) failed to upload` });
      }
    } catch (err) {
      console.log('Photo upload error:', err);
      Toast.show({ type: 'error', text1: 'Photo upload failed' });
    } finally {
      setIsUploadingPhotos(false);
    }
  };

  const takePhoto = async () => {
    setImagePickerModalVisible(false);
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({ type: 'error', text1: 'Camera permission denied' });
        return;
      }
      // Save draft BEFORE opening camera (Android may kill the app while camera is open)
      await saveDraft();
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.6,
      });
      if (!result.canceled && result.assets) {
        InteractionManager.runAfterInteractions(async () => {
          try {
            const resizedUri = await resizeImage(result.assets[0].uri);
            await uploadPickedImages([resizedUri]);
          } catch (resizeErr) {
            console.log('Image resize failed, using original:', resizeErr);
            await uploadPickedImages([result.assets[0].uri]);
          }
        });
      }
    } catch (e) {
      console.log('Camera Error:', e);
      Toast.show({ type: 'error', text1: 'Camera failed', text2: 'Please try again' });
    }
  };

  const pickFromGallery = async () => {
    setImagePickerModalVisible(false);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({ type: 'error', text1: 'Gallery permission denied' });
        return;
      }
      // Save draft BEFORE opening gallery (Android may kill the app while gallery is open)
      await saveDraft();
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.6,
        selectionLimit: 5 - images.length,
      });
      if (!result.canceled && result.assets) {
        InteractionManager.runAfterInteractions(async () => {
          try {
            const resizedUris: string[] = [];
            for (const asset of result.assets) {
              const resized = await resizeImage(asset.uri);
              resizedUris.push(resized);
            }
            await uploadPickedImages(resizedUris);
          } catch (resizeErr) {
            console.log('Gallery resize failed, using originals:', resizeErr);
            const originals = result.assets.map((a) => a.uri);
            await uploadPickedImages(originals);
          }
        });
      }
    } catch (e) {
      console.log('Gallery Error:', e);
      Toast.show({ type: 'error', text1: 'Gallery failed', text2: 'Please try again' });
    }
  };

  const handleOpenReview = () => {
    const missing: string[] = [];

    if (!title.trim()) missing.push('Product Title');

    // Category checks
    if (majorCategory === 'WASTE') {
      if (!wasteCategory) missing.push('Material Category');
      if (!wasteSubcategory) missing.push('Specific Type');
    } else if (majorCategory === 'PRODUCTS') {
      if (!productType) missing.push('Product Type');
    } else if (majorCategory === 'MACHINARIES') {
      if (!machineryCategory) missing.push('Machinery Category');
      if (!machineName.trim()) missing.push('Machine Name');
    } else if (majorCategory === 'SERVICE') {
      if (!serviceType) missing.push('Service Type');
    }

    if (!price.trim()) missing.push('Price');
    if (!weight.trim()) missing.push('Weight');

    // Location checks
    if (locationPreference === 'GPS') {
      if (!address.trim()) {
        missing.push("GPS Location (Please tap 'Use GPS' or 'Pick on Map')");
      }
    } else {
      if (!state) missing.push('State dropdown');
      if (!city) missing.push('District dropdown');
      if (!address.trim()) missing.push('Address details');
    }

    if (missing.length > 0) {
      Toast.show({
        type: 'error',
        text1: 'Required Fields Missing',
        text2: `Please fill in: ${missing.join(', ')}`,
        visibilityTime: 5000,
      });
      return;
    }
    setShowReview(true);
  };

  const handleSubmit = async () => {
    setShowReview(false);
    setLoading(true);
    try {
      const uploadedUrls = images;

      const finalCategory = majorCategory === 'WASTE' ? wasteCategory : majorCategory;
      const finalSubcategory =
        majorCategory === 'WASTE'
          ? wasteSubcategory
          : majorCategory === 'PRODUCTS'
            ? productType
            : majorCategory === 'MACHINARIES'
              ? machineName.trim()
              : serviceType;

      let fullLocation = address.trim();
      if (locationPreference === 'MANUAL') {
        const cityVal = cities.find((c) => c.code === city)?.value || city;
        const stateVal = states.find((s) => s.code === state)?.value || state;
        fullLocation = [address.trim(), cityVal, stateVal].filter(Boolean).join(', ');
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || undefined,
        price: parseFloat(price),
        negotiable,
        condition: 'NEW',
        location: fullLocation,
        wasteCategory: finalCategory,
        wasteSubcategory: finalSubcategory,
        weight: parseFloat(weight),
        weightUnit,
        imageUrls: uploadedUrls,
        contactPhone: contactPhone.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
      };

      const res = editingListing
        ? await listingsApi.update(editingListing.id, payload)
        : await listingsApi.create(payload);

      if (res.success) {
        Toast.show({
          type: 'success',
          text1: editingListing ? 'Listing updated!' : 'Listing published!',
        });
        // Clear draft from storage after successful submission
        await clearDraft();
        setTitle('');
        setDescription('');
        setPrice('');
        setWeight('');
        setState('');
        setCity('');
        setAddress('');
        setWasteCategory('');
        setWasteSubcategory('');
        setMachineName('');
        setImages([]);
        navigation.navigate('Home');
      } else {
        Toast.show({ type: 'error', text1: 'Action failed', text2: res.message });
      }
    } catch (e: any) {
      console.log('Submit Error:', e);
      Toast.show({
        type: 'error',
        text1: 'Server error',
        text2: e.message || 'Failed to process listing',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.toolbarBtn}>
          <Ionicons name="arrow-back" size={24} color="#E5EDC4" />
        </TouchableOpacity>
        <Text style={styles.toolbarTitle}>{editingListing ? 'Edit Product' : 'Add Product'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.formContainer}>
            <View style={styles.formSection}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Ionicons name="pricetag-outline" size={18} color="#4D8D40" style={{ marginRight: 6 }} />
                <Text style={[styles.label, { marginBottom: 0 }]}>1. Product Title *</Text>
              </View>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Copper Scrap"
                style={styles.input}
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.label}>2. Listing Category *</Text>
              <TouchableOpacity
                onPress={() => setMajorCatModalVisible(true)}
                style={[styles.selector, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
                <Ionicons
                  name={
                    majorCategory === 'WASTE'
                      ? 'trash-outline'
                      : majorCategory === 'PRODUCTS'
                        ? 'cube-outline'
                        : majorCategory === 'MACHINARIES'
                          ? 'construct-outline'
                          : 'briefcase-outline'
                  }
                  size={20}
                  color="#4D8D40"
                />
                <Text style={[styles.selectorValue, { flex: 1 }]}>
                  {majorCategory === 'WASTE'
                    ? 'Waste'
                    : majorCategory === 'PRODUCTS'
                      ? 'Products'
                      : majorCategory === 'MACHINARIES'
                        ? 'Machinaries'
                        : 'Service'}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#1A3124" />
              </TouchableOpacity>
            </View>

            {majorCategory === 'WASTE' && (
              <>
                <View style={styles.formSection}>
                  <Text style={styles.label}>3. Material Category *</Text>
                  <TouchableOpacity
                    onPress={() => setWasteCatModalVisible(true)}
                    style={styles.selector}>
                    <Text style={wasteCategory ? styles.selectorValue : styles.placeholder}>
                      {wasteCategories.find((c) => c.code === wasteCategory)?.value ||
                        'Select Category'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#1A3124" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.label}>4. Specific Type *</Text>
                  <TouchableOpacity
                    onPress={() => setWasteSubModalVisible(true)}
                    style={styles.selector}>
                    <Text style={wasteSubcategory ? styles.selectorValue : styles.placeholder}>
                      {wasteSubcategories.find((c) => c.code === wasteSubcategory)?.value ||
                        'Select Type'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#1A3124" />
                  </TouchableOpacity>
                </View>
              </>
            )}

            {majorCategory === 'PRODUCTS' && (
              <View style={styles.formSection}>
                <Text style={styles.label}>3. Product Type *</Text>
                <TouchableOpacity
                  onPress={() => setProductTypeModalVisible(true)}
                  style={styles.selector}>
                  <Text style={styles.selectorValue}>
                    {productType === 'ORGANIC_MANURE' ? 'Organic Manure' : 'Pyrooil'}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color="#1A3124" />
                </TouchableOpacity>
              </View>
            )}

            {majorCategory === 'MACHINARIES' && (
              <>
                <View style={styles.formSection}>
                  <Text style={styles.label}>3. Machinery Category *</Text>
                  <TouchableOpacity
                    onPress={() => setMachineryCatModalVisible(true)}
                    style={styles.selector}>
                    <Text style={styles.selectorValue}>
                      {machineryCategory === 'RECYCLING_MACHINE'
                        ? 'Recycling Machinery'
                        : machineryCategory === 'SHREDDER'
                          ? 'Shredders & Crushers'
                          : machineryCategory === 'COMPACTOR'
                            ? 'Compactors & Balers'
                            : machineryCategory === 'SORTING_SYSTEM'
                              ? 'Sorting Systems'
                              : 'Others'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#1A3124" />
                  </TouchableOpacity>
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.label}>4. Machine Name *</Text>
                  <TextInput
                    value={machineName}
                    onChangeText={setMachineName}
                    placeholder="e.g. Hydraulic Baler 50T"
                    style={styles.input}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
              </>
            )}

            {majorCategory === 'SERVICE' && (
              <View style={styles.formSection}>
                <Text style={styles.label}>3. Service Type *</Text>
                <TouchableOpacity
                  onPress={() => setServiceTypeModalVisible(true)}
                  style={styles.selector}>
                  <Text style={styles.selectorValue}>
                    {serviceType === 'CONSULTING_AWARENESS'
                      ? 'Consulting Service (Awareness)'
                      : serviceType === 'BIO_METHONIZATION'
                        ? 'Bio Methonization'
                        : 'Bio Gas'}
                  </Text>
                  <Ionicons name="chevron-down" size={20} color="#1A3124" />
                </TouchableOpacity>
              </View>
            )}

            <View style={styles.formSection}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                <View style={{ flex: 1, marginRight: 20 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <Ionicons name="cash-outline" size={18} color="#4D8D40" style={{ marginRight: 6 }} />
                    <Text style={[styles.label, { marginBottom: 0 }]}>4. Set Price (₹) *</Text>
                  </View>
                  <TextInput
                    value={price}
                    onChangeText={setPrice}
                    placeholder="0.00"
                    keyboardType="numeric"
                    style={styles.input}
                    placeholderTextColor="#9CA3AF"
                  />
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={[styles.label, { marginBottom: 4 }]}>Negotiable</Text>
                  <Switch
                    value={negotiable}
                    onValueChange={setNegotiable}
                    trackColor={{ false: '#4D8D40', true: '#4D8D40' }}
                  />
                </View>
              </View>
            </View>

            <View style={styles.formSection}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Ionicons name="scale-outline" size={18} color="#4D8D40" style={{ marginRight: 6 }} />
                <Text style={[styles.label, { marginBottom: 0 }]}>5. Weight *</Text>
              </View>
              <View style={styles.weightRow}>
                <TextInput
                  value={weight}
                  onChangeText={setWeight}
                  placeholder="e.g. 500"
                  keyboardType="numeric"
                  style={styles.weightInput}
                  placeholderTextColor="#9CA3AF"
                />
                <TouchableOpacity
                  style={styles.unitSelector}
                  onPress={() => setUnitDropdownVisible(true)}>
                  <Text style={styles.unitSelectorText}>{weightUnit}</Text>
                  <Ionicons name="chevron-down" size={16} color="#4D8D40" />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.formSection}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Ionicons name="location-outline" size={18} color="#4D8D40" style={{ marginRight: 6 }} />
                <Text style={[styles.label, { marginBottom: 0 }]}>6. Your Location *</Text>
              </View>

              {/* Location Preference Segmented Picker */}
              <View style={styles.locationPreferenceContainer}>
                <TouchableOpacity
                  onPress={() => setLocationPreference('MANUAL')}
                  style={[
                    styles.preferenceTab,
                    locationPreference === 'MANUAL' && styles.preferenceTabActive,
                  ]}>
                  <Ionicons
                    name="create-outline"
                    size={18}
                    color={locationPreference === 'MANUAL' ? '#4D8D40' : '#1A3124'}
                  />
                  <Text
                    style={[
                      styles.preferenceTabText,
                      locationPreference === 'MANUAL' && styles.preferenceTabTextActive,
                    ]}>
                    Manual Select
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setLocationPreference('GPS')}
                  style={[
                    styles.preferenceTab,
                    locationPreference === 'GPS' && styles.preferenceTabActive,
                  ]}>
                  <Ionicons
                    name="navigate-outline"
                    size={18}
                    color={locationPreference === 'GPS' ? '#4D8D40' : '#1A3124'}
                  />
                  <Text
                    style={[
                      styles.preferenceTabText,
                      locationPreference === 'GPS' && styles.preferenceTabTextActive,
                    ]}>
                    GPS / Map
                  </Text>
                </TouchableOpacity>
              </View>

              {locationPreference === 'GPS' ? (
                <View style={styles.gpsContainer}>
                  {loadingCurrentLocation ? (
                    <ActivityIndicator
                      size="small"
                      color="#4D8D40"
                      style={{ marginVertical: 12 }}
                    />
                  ) : (
                    <>
                      <View style={styles.gpsButtonsRow}>
                        <TouchableOpacity
                          onPress={handleUseCurrentLocation}
                          style={styles.gpsActionBtn}>
                          <Ionicons name="location" size={20} color="#fff" />
                          <Text style={styles.gpsActionBtnText}>Use GPS</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={handleOpenMapPicker}
                          style={[
                            styles.gpsActionBtn,
                            {
                              backgroundColor: '#F5F8EC',
                              borderWidth: 1.5,
                              borderColor: '#4D8D40',
                            },
                          ]}>
                          <Ionicons name="map" size={20} color="#4D8D40" />
                          <Text style={[styles.gpsActionBtnText, { color: '#4D8D40' }]}>
                            Pick on Map
                          </Text>
                        </TouchableOpacity>
                      </View>

                      {/* Resolved Location Output */}
                      {state || city || address ? (
                        <View style={styles.resolvedAddressBox}>
                          <View
                            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                            <Ionicons name="checkmark-circle" size={16} color="#4D8D40" />
                            <Text style={styles.resolvedAddressTitle}>RESOLVED LOCATION</Text>
                          </View>
                          <Text style={styles.resolvedAddressText}>
                            {`${address ? address + ', ' : ''}${cities.find((c) => c.code === city)?.value || ''}${city ? ', ' : ''}${states.find((s) => s.code === state)?.value || ''}`}
                          </Text>
                          <TouchableOpacity
                            onPress={() => {
                              setLocationPreference('MANUAL');
                            }}
                            style={styles.tweakManualBtn}>
                            <Text style={styles.tweakManualBtnText}>Tweak manual details</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <Text style={styles.gpsHelpText}>
                          Tap one of the options above to automatically locate your factory/office.
                        </Text>
                      )}
                    </>
                  )}
                </View>
              ) : (
                <View style={{ gap: 16, marginTop: 8 }}>
                  <TouchableOpacity
                    onPress={() => setStateModalVisible(true)}
                    style={styles.selectorField}>
                    <Text style={state ? styles.selectorValue : styles.placeholder}>
                      {states.find((s) => s.code === state)?.value || 'Select State'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#1A3124" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setCityModalVisible(true)}
                    style={styles.selectorField}
                    disabled={!state}>
                    <Text style={city ? styles.selectorValue : styles.placeholder}>
                      {cities.find((c) => c.code === city)?.value || 'Select District'}
                    </Text>
                    <Ionicons name="chevron-down" size={20} color="#1A3124" />
                  </TouchableOpacity>

                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    placeholder="Factory Address, Street, Area"
                    style={styles.addressTextInput}
                    placeholderTextColor="#9CA3AF"
                    multiline
                  />
                </View>
              )}
            </View>

            <View style={styles.formSection}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Ionicons name="document-text-outline" size={18} color="#4D8D40" style={{ marginRight: 6 }} />
                <Text style={[styles.label, { marginBottom: 0 }]}>7. Additional Details (Optional)</Text>
              </View>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Mention quality standards or specific requirements..."
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                style={styles.textArea}
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={[styles.formSection, { borderBottomWidth: 0 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Ionicons name="images-outline" size={18} color="#4D8D40" style={{ marginRight: 6 }} />
                <Text style={[styles.label, { marginBottom: 0 }]}>8. Product Photos</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.photoScroll}>
                {images.map((uri, i) => (
                  <View key={i} style={styles.imagePreview}>
                    <Image source={{ uri: formatImageUrl(uri) }} style={styles.image} />

                    {/* Loading spinner overlay if photo is currently uploading */}
                    {uri.startsWith('file://') && (
                      <View
                        style={[
                          StyleSheet.absoluteFill,
                          {
                            backgroundColor: 'rgba(26, 49, 36,0.4)',
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderRadius: 8,
                          },
                        ]}>
                        <ActivityIndicator color="#fff" size="small" />
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      style={styles.deleteBtn}>
                      <Ionicons name="close" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
                {images.length < 5 && (
                  <TouchableOpacity
                    onPress={() => setImagePickerModalVisible(true)}
                    style={styles.addBtn}>
                    <Ionicons name="camera" size={32} color="#4D8D40" />
                    <Text style={styles.addBtnText}>Add Photo</Text>
                    <Text style={styles.addBtnLimit}>{images.length}/5</Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>

            {isUploadingPhotos ? (
              <View
                style={[
                  styles.mainBtn,
                  {
                    backgroundColor: '#1A3124',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    gap: 10,
                  },
                ]}>
                <ActivityIndicator color="#fff" size="small" />
                <Text style={styles.mainBtnText}>UPLOADING IMAGES... PLEASE WAIT</Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={handleOpenReview}
                disabled={loading}
                style={styles.mainBtn}>
                <Text style={styles.mainBtnText}>CONTINUE TO REVIEW</Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Review Modal */}
      <Modal visible={showReview} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Check Your Details</Text>
              <TouchableOpacity onPress={() => setShowReview(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginBottom: 20 }}>
              <View style={styles.reviewSection}>
                <Text style={styles.reviewLabel}>Product Title</Text>
                <Text style={styles.reviewValue}>{title}</Text>
              </View>

              <View style={styles.reviewRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewLabel}>Category</Text>
                  <Text style={styles.reviewValue}>
                    {majorCategory === 'WASTE'
                      ? wasteCategories.find((c) => c.code === wasteCategory)?.value || ''
                      : majorCategory === 'PRODUCTS'
                        ? 'Products'
                        : majorCategory === 'MACHINARIES'
                          ? 'Machinaries'
                          : 'Service'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewLabel}>
                    {majorCategory === 'MACHINARIES' ? 'Machine Name' : 'Type'}
                  </Text>
                  <Text style={styles.reviewValue}>
                    {majorCategory === 'WASTE'
                      ? wasteSubcategories.find((s) => s.code === wasteSubcategory)?.value || ''
                      : majorCategory === 'PRODUCTS'
                        ? productType === 'ORGANIC_MANURE'
                          ? 'Organic Manure'
                          : 'Pyrooil'
                        : majorCategory === 'MACHINARIES'
                          ? machineName
                          : serviceType === 'CONSULTING_AWARENESS'
                            ? 'Consulting (Awareness)'
                            : serviceType === 'BIO_METHONIZATION'
                              ? 'Bio Methonization'
                              : 'Bio Gas'}
                  </Text>
                </View>
              </View>

              <View style={styles.reviewRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewLabel}>Price</Text>
                  <Text style={styles.reviewValue}>
                    ₹{price} {negotiable ? '(Negotiable)' : ''}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewLabel}>Weight</Text>
                  <Text style={styles.reviewValue}>
                    {weight} {weightUnit}
                  </Text>
                </View>
              </View>

              <View style={styles.reviewSection}>
                <Text style={styles.reviewLabel}>Location</Text>
                <Text
                  style={
                    styles.reviewValue
                  }>{`${address}, ${cities.find((c) => c.code === city)?.value || ''}, ${states.find((s) => s.code === state)?.value || ''}`}</Text>
              </View>

              <View style={styles.reviewSection}>
                <Text style={styles.reviewLabel}>Description</Text>
                <Text style={styles.reviewValue}>{description || 'No description provided'}</Text>
              </View>

              <View style={styles.reviewSection}>
                <Text style={styles.reviewLabel}>Photos ({images.length})</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 8 }}>
                  {images.map((uri, i) => (
                    <Image key={i} source={{ uri }} style={styles.reviewImage} />
                  ))}
                </ScrollView>
              </View>
            </ScrollView>

            <View style={{ gap: 12 }}>
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading}
                style={[styles.mainBtn, { marginTop: 0 }]}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.mainBtnText}>CONFIRM & POST</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowReview(false)}
                style={[styles.mainBtn, { marginTop: 0, backgroundColor: '#4D8D40' }]}>
                <Text style={[styles.mainBtnText, { color: '#1A3124' }]}>EDIT DETAILS</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Category Modal */}
      <Modal visible={wasteCatModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Category</Text>
              <TouchableOpacity onPress={() => setWasteCatModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={wasteCategories}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setWasteCategory(item.code);
                    setWasteCatModalVisible(false);
                  }}
                  style={[styles.modalItem, wasteCategory === item.code && styles.modalItemActive]}>
                  <Text
                    style={[
                      styles.modalItemText,
                      wasteCategory === item.code && styles.modalItemTextActive,
                    ]}>
                    {item.value}
                  </Text>
                  {wasteCategory === item.code && (
                    <Ionicons name="checkmark" size={20} color="#4D8D40" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Sub-Category Modal */}
      <Modal visible={wasteSubModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Material Type</Text>
              <TouchableOpacity onPress={() => setWasteSubModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={wasteSubcategories.filter(
                (s) => !wasteCategory || s.parentCode === wasteCategory
              )}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setWasteSubcategory(item.code);
                    setWasteSubModalVisible(false);
                  }}
                  style={[
                    styles.modalItem,
                    wasteSubcategory === item.code && styles.modalItemActive,
                  ]}>
                  <Text
                    style={[
                      styles.modalItemText,
                      wasteSubcategory === item.code && styles.modalItemTextActive,
                    ]}>
                    {item.value}
                  </Text>
                  {wasteSubcategory === item.code && (
                    <Ionicons name="checkmark" size={20} color="#4D8D40" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* State Modal */}
      <Modal visible={stateModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose State</Text>
              <TouchableOpacity onPress={() => setStateModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={states}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setState(item.code);
                    setStateModalVisible(false);
                    setCity('');
                  }}
                  style={[styles.modalItem, state === item.code && styles.modalItemActive]}>
                  <Text
                    style={[
                      styles.modalItemText,
                      state === item.code && styles.modalItemTextActive,
                    ]}>
                    {item.value}
                  </Text>
                  {state === item.code && <Ionicons name="checkmark" size={20} color="#4D8D40" />}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* City Modal */}
      <Modal visible={cityModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose District</Text>
              <TouchableOpacity onPress={() => setCityModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={cities.filter((c) => c.parentCode === state)}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setCity(item.code);
                    setCityModalVisible(false);
                  }}
                  style={[styles.modalItem, city === item.code && styles.modalItemActive]}>
                  <Text
                    style={[
                      styles.modalItemText,
                      city === item.code && styles.modalItemTextActive,
                    ]}>
                    {item.value}
                  </Text>
                  {city === item.code && <Ionicons name="checkmark" size={20} color="#4D8D40" />}
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={{ textAlign: 'center', padding: 20, color: '#999' }}>
                  Select a state first
                </Text>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Major Category Modal */}
      <Modal visible={majorCatModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Listing Category</Text>
              <TouchableOpacity onPress={() => setMajorCatModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={[
                { code: 'WASTE', value: 'Waste', icon: 'trash-outline' },
                { code: 'PRODUCTS', value: 'Products', icon: 'cube-outline' },
                { code: 'MACHINARIES', value: 'Machinaries', icon: 'construct-outline' },
                { code: 'SERVICE', value: 'Service', icon: 'briefcase-outline' },
              ]}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setMajorCategory(item.code as any);
                    setMajorCatModalVisible(false);
                  }}
                  style={[styles.modalItem, majorCategory === item.code && styles.modalItemActive]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                    <Ionicons
                      name={item.icon as any}
                      size={20}
                      color={majorCategory === item.code ? '#4D8D40' : '#1A3124'}
                    />
                    <Text
                      style={[
                        styles.modalItemText,
                        majorCategory === item.code && styles.modalItemTextActive,
                        { marginLeft: 0 },
                      ]}>
                      {item.value}
                    </Text>
                  </View>
                  {majorCategory === item.code && (
                    <Ionicons name="checkmark" size={20} color="#4D8D40" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Product Type Modal */}
      <Modal visible={productTypeModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Product Type</Text>
              <TouchableOpacity onPress={() => setProductTypeModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={[
                { code: 'ORGANIC_MANURE', value: 'Organic Manure' },
                { code: 'PYROOIL', value: 'Pyrooil' },
              ]}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setProductType(item.code);
                    setProductTypeModalVisible(false);
                  }}
                  style={[styles.modalItem, productType === item.code && styles.modalItemActive]}>
                  <Text
                    style={[
                      styles.modalItemText,
                      productType === item.code && styles.modalItemTextActive,
                    ]}>
                    {item.value}
                  </Text>
                  {productType === item.code && (
                    <Ionicons name="checkmark" size={20} color="#4D8D40" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Machinery Category Modal */}
      <Modal visible={machineryCatModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Machinery Category</Text>
              <TouchableOpacity onPress={() => setMachineryCatModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={[
                { code: 'RECYCLING_MACHINE', value: 'Recycling Machinery' },
                { code: 'SHREDDER', value: 'Shredders & Crushers' },
                { code: 'COMPACTOR', value: 'Compactors & Balers' },
                { code: 'SORTING_SYSTEM', value: 'Sorting Systems' },
                { code: 'OTHERS', value: 'Others' },
              ]}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setMachineryCategory(item.code);
                    setMachineryCatModalVisible(false);
                  }}
                  style={[
                    styles.modalItem,
                    machineryCategory === item.code && styles.modalItemActive,
                  ]}>
                  <Text
                    style={[
                      styles.modalItemText,
                      machineryCategory === item.code && styles.modalItemTextActive,
                    ]}>
                    {item.value}
                  </Text>
                  {machineryCategory === item.code && (
                    <Ionicons name="checkmark" size={20} color="#4D8D40" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Service Type Modal */}
      <Modal visible={serviceTypeModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Service Type</Text>
              <TouchableOpacity onPress={() => setServiceTypeModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={[
                { code: 'CONSULTING_AWARENESS', value: 'Consulting Service (Awareness)' },
                { code: 'BIO_METHONIZATION', value: 'Bio Methonization' },
                { code: 'BIO_GAS', value: 'Bio Gas' },
              ]}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setServiceType(item.code);
                    setServiceTypeModalVisible(false);
                  }}
                  style={[styles.modalItem, serviceType === item.code && styles.modalItemActive]}>
                  <Text
                    style={[
                      styles.modalItemText,
                      serviceType === item.code && styles.modalItemTextActive,
                    ]}>
                    {item.value}
                  </Text>
                  {serviceType === item.code && (
                    <Ionicons name="checkmark" size={20} color="#4D8D40" />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Image Picker Modal */}
      <Modal visible={imagePickerModalVisible} animationType="slide" transparent>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setImagePickerModalVisible(false)}>
          <View style={styles.imagePickerModal}>
            <Text style={styles.modalTitle}>Add Photo</Text>

            <TouchableOpacity onPress={takePhoto} style={styles.pickerBtn}>
              <Ionicons name="camera" size={28} color="#4D8D40" />
              <Text style={styles.pickerBtnText}>Take Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={pickFromGallery}
              style={[styles.pickerBtn, { borderBottomWidth: 0 }]}>
              <Ionicons name="images" size={28} color="#4D8D40" />
              <Text style={styles.pickerBtnText}>Choose from Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setImagePickerModalVisible(false)}
              style={[
                styles.mainBtn,
                { backgroundColor: '#4D8D40', marginTop: 16, marginBottom: 0 },
              ]}>
              <Text style={[styles.mainBtnText, { color: '#1A3124' }]}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
      {/* ── Unit Dropdown Modal ─────────────────────────── */}
      <Modal visible={unitDropdownVisible} animationType="fade" transparent>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setUnitDropdownVisible(false)}>
          <View style={[styles.imagePickerModal, { paddingBottom: 40 }]}>
            <Text style={styles.modalTitle}>Select Unit</Text>
            {(['kg', 'tonnes'] as const).map((unit) => (
              <TouchableOpacity
                key={unit}
                style={[styles.pickerBtn, weightUnit === unit && { backgroundColor: '#F5F8EC' }]}
                onPress={() => {
                  setWeightUnit(unit);
                  setUnitDropdownVisible(false);
                }}>
                <Ionicons
                  name={weightUnit === unit ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={weightUnit === unit ? '#4D8D40' : '#4D8D40'}
                />
                <Text style={[styles.pickerBtnText, weightUnit === unit && { color: '#4D8D40' }]}>
                  {unit === 'kg' ? 'Kilograms (kg)' : 'Metric Tonnes (t)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Map Pin Picker Modal */}
      <Modal visible={mapModalVisible} animationType="slide">
        <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
          {/* Map Header */}
          <View style={styles.mapModalHeader}>
            <TouchableOpacity onPress={() => setMapModalVisible(false)} style={styles.toolbarBtn}>
              <Ionicons name="close" size={26} color="#E5EDC4" />
            </TouchableOpacity>
            <Text style={styles.toolbarTitle}>Drag Map to Pin Location</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Map View */}
          <View style={{ flex: 1, position: 'relative' }}>
            <MapView
              style={{ flex: 1 }}
              region={mapRegion}
              onRegionChangeComplete={(region) => {
                setMapRegion(region);
                setMapPinCoords({ latitude: region.latitude, longitude: region.longitude });
              }}
              showsUserLocation
              showsMyLocationButton
            />

            {/* Center-pin overlay marker */}
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              <Ionicons
                name="location"
                size={42}
                color="#4D8D40"
                style={{ transform: [{ translateY: -21 }] }}
              />
            </View>
          </View>

          {/* Confirm Action Button */}
          <View
            style={{
              padding: 20,
              backgroundColor: '#ffffff',
              borderTopWidth: 1,
              borderTopColor: '#4D8D40',
            }}>
            <TouchableOpacity
              onPress={handleConfirmMapLocation}
              style={[styles.mainBtn, { marginTop: 0 }]}>
              <Text style={styles.mainBtnText}>CONFIRM PINNED LOCATION</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  toolbar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  toolbarBtn: { padding: 4 },
  toolbarTitle: { fontFamily: F.bold, fontSize: 18, color: '#1A3124' },
  formContainer: { paddingHorizontal: 20, paddingTop: 12 },
  formSection: { paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#4D8D40' },
  label: {
    fontFamily: F.bold,
    fontSize: 12,
    color: '#1A3124',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: { fontFamily: F.regular, fontSize: 16, color: '#1A3124', padding: 0 },
  selector: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectorValue: { fontFamily: F.regular, fontSize: 16, color: '#1A3124' },
  placeholder: { fontFamily: F.regular, fontSize: 16, color: '#9CA3AF' },
  inputWithIcon: { flexDirection: 'row', alignItems: 'center' },

  textArea: { fontFamily: F.regular, height: 100, fontSize: 14, color: '#1A3124', paddingTop: 0 },
  photoScroll: { paddingVertical: 10 },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginRight: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  deleteBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(26, 49, 36,0.5)',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#F5F8EC',
    borderWidth: 1.5,
    borderColor: '#4D8D40',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: { fontFamily: F.bold, color: '#4D8D40', fontSize: 11, marginTop: 4 },
  addBtnLimit: { fontFamily: F.regular, color: '#4D8D40', fontSize: 10, marginTop: 2 },
  mainBtn: {
    backgroundColor: '#4D8D40',
    height: 52,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginTop: 32,
    marginBottom: 20,
  },
  mainBtnText: { fontFamily: F.extraBold, color: '#fff', fontSize: 15, letterSpacing: 0.5 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(26, 49, 36,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#F5F8EC',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  modalTitle: { fontFamily: F.bold, fontSize: 18, color: '#1A3124', marginBottom: 20 },
  modalItem: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDC4',
  },
  modalItemActive: { backgroundColor: '#F5F8EC', marginHorizontal: -24, paddingHorizontal: 24 },
  modalItemText: { fontFamily: F.medium, fontSize: 16, color: '#1A3124' },
  modalItemTextActive: { fontFamily: F.bold, color: '#4D8D40' },
  imagePickerModal: {
    backgroundColor: '#F5F8EC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  pickerBtnText: { fontFamily: F.semiBold, fontSize: 16, color: '#1A3124', marginLeft: 16 },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4D8D40',
    borderRadius: 10,
    overflow: 'hidden',
  },
  weightInput: {
    flex: 1,
    fontSize: 16,
    color: '#1A3124',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: F.regular,
  },
  unitSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderLeftWidth: 1,
    borderLeftColor: '#4D8D40',
  },
  unitSelectorText: {
    fontFamily: F.extraBold,
    fontSize: 15,
    color: '#4D8D40',
  },
  suggestionBox: {
    marginTop: 4,
    backgroundColor: '#F5F8EC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4D8D40',
    overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  suggestionText: {
    fontFamily: F.medium,
    flex: 1,
    fontSize: 13,
    color: '#1A3124',
  },
  reviewSection: {
    marginBottom: 20,
    backgroundColor: '#F5F8EC',
    padding: 16,
    borderRadius: 16,
  },
  reviewRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  reviewLabel: {
    fontFamily: F.bold,
    fontSize: 10,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  reviewValue: {
    fontFamily: F.semiBold,
    fontSize: 15,
    color: '#1A3124',
  },
  reviewImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    marginRight: 10,
  },
  // Map Modal and location preference styles
  mapModalHeader: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#ffffff',
  },
  locationPreferenceContainer: {
    flexDirection: 'row',
    borderWidth: 1.5,
    borderColor: '#4D8D40',
    backgroundColor: '#F5F8EC',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  preferenceTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 8,
  },
  preferenceTabActive: {
    backgroundColor: '#F5F8EC',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  preferenceTabText: {
    fontFamily: F.bold,
    fontSize: 12,
    color: '#1A3124',
    textTransform: 'uppercase',
  },
  preferenceTabTextActive: {
    color: '#4D8D40',
  },
  gpsContainer: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#F5F8EC',
    borderWidth: 1.5,
    borderColor: '#4D8D40',
    alignItems: 'center',
    width: '100%',
  },
  gpsButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: 14,
  },
  gpsActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4D8D40',
    height: 46,
    borderRadius: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  gpsActionBtnText: {
    fontFamily: F.bold,
    fontSize: 12,
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  gpsHelpText: {
    fontFamily: F.medium,
    fontSize: 11,
    color: '#4D8D40',
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: 12,
  },
  resolvedAddressBox: {
    width: '100%',
    backgroundColor: '#F5F8EC',
    borderWidth: 1,
    borderColor: '#E5EDC4',
    borderRadius: 12,
    padding: 14,
  },
  resolvedAddressTitle: {
    fontFamily: F.bold,
    fontSize: 10,
    color: '#16A34A',
    letterSpacing: 1,
    marginLeft: 6,
  },
  resolvedAddressText: {
    fontFamily: F.semiBold,
    fontSize: 13,
    color: '#1A3124',
    lineHeight: 18,
    marginTop: 4,
  },
  tweakManualBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  tweakManualBtnText: {
    fontFamily: F.bold,
    fontSize: 10,
    color: '#4D8D40',
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
  },
  selectorField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 50,
    borderWidth: 1.5,
    borderColor: '#4D8D40',
    borderRadius: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F5F8EC',
  },
  addressTextInput: {
    fontFamily: F.regular,
    fontSize: 15,
    color: '#1A3124',
    borderWidth: 1.5,
    borderColor: '#4D8D40',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    minHeight: 80,
    backgroundColor: '#F5F8EC',
    textAlignVertical: 'top',
  },
});
