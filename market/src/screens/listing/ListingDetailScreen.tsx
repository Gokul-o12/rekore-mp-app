import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Dimensions,
  Linking,
  StatusBar,
  StyleSheet,
  Modal,
  Share,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { listingsApi } from '@/api/listings.api';
import { ordersApi } from '@/api/orders.api';
import client from '@/api/client';
import { useAuthStore } from '@/store/auth.store';
import { useWishlistStore } from '@/store/wishlist.store';
import { useAppConfigStore } from '@/store/app-config.store';
import type { Listing } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { F } from '@/theme/typography';
import { formatImageUrl } from '../../utils/image';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');
const IMAGE_HEIGHT = 420;

function formatPrice(price: number): string {
  try {
    return '₹' + price.toFixed(0).replace(/(\d)(?=(\d{2})+\d$)/g, '$1,');
  } catch (e) {
    return '₹' + price;
  }
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (e) {
    return dateStr;
  }
}

function formatMaterialName(name: string): string {
  if (!name) return '';
  return name
    .replace(/_/g, ' ')
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function ListingDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { listingId } = route.params as { listingId: number };
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();
  const config = useAppConfigStore((s) => s.config);
  const mobileBuyNowDisabled = config?.mobileBuyNowDisabled;
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlistStore();
  const isFav = isInWishlist(listingId);

  const [listing, setListing] = useState<Listing | null>(null);
  const isElite = !!(config?.eliteSubscriptionEnabled && listing?.sellerEliteVerified);
  const [loading, setLoading] = useState(true);
  const [imageIndex, setImageIndex] = useState(0);
  const [sellerModalVisible, setSellerModalVisible] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);

  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDescription, setReportDescription] = useState('');
  const [isReporting, setIsReporting] = useState(false);

  const submitReport = () => {
    if (!reportReason) {
      alert('Please select a reason for reporting');
      return;
    }
    setIsReporting(true);

    const newReport = {
      listingId: listing?.id || '101',
      listingTitle: listing?.title || 'Flagged Product',
      listingCategory: formatMaterialName(listing?.wasteCategory || ''),
      listingPrice: listing?.price || 0,
      listingLocation: listing?.location || 'Unknown Location',
      sellerId: listing?.sellerId || '12',
      sellerName: listing?.sellerName || 'Hello H',
      sellerEmail: 'helloh@rekore.com',
      reporterName: user?.fullName || 'Active Buyer',
      reason: reportReason,
      description: reportDescription || 'No additional description provided by reporter.',
    };

    client
      .post('/marketplace/reports', newReport)
      .then(() => {
        setIsReporting(false);
        setReportModalVisible(false);
        setReportReason('');
        setReportDescription('');
        alert('Listing reported successfully. Our moderators will review it shortly. Thank you!');
      })
      .catch((err) => {
        console.error('Report save error:', err);
        setIsReporting(false);
        alert('Failed to submit report. Please try again.');
      });
  };

  const handleShare = async () => {
    if (!listing) return;
    try {
      const shareUrl = `https://rekore.com/listing/${listing.id}`;
      const message = `Check out this material on Rekore: ${listing.title} for ${formatPrice(listing.price)}.\n\nView details: ${shareUrl}`;
      await Share.share({
        message,
        url: shareUrl,
        title: listing.title,
      });
    } catch (error) {
      console.log('Share Error:', error);
    }
  };

  const handleCallSeller = () => {
    if (!listing) return;
    const phoneNumber = listing.sellerPhone || listing.contactPhone;
    if (phoneNumber) {
      Linking.openURL(`tel:${phoneNumber}`).catch(() => {
        alert('Failed to initiate call. Direct dialing not supported on this device.');
      });
    } else {
      alert('Seller phone number not registered');
    }
  };

  const handleChat = async () => {
    if (!listing || !user) return;

    setChatLoading(true);
    try {
      // Check if buyer already has an order for this listing
      const existingRes = await ordersApi.getForListing(listing.id);
      if (existingRes.data) {
        navigation.navigate('ChatDetail', {
          orderId: existingRes.data.id,
          name: listing.sellerName || 'Seller',
          listingTitle: listing.title,
          type: 'buy',
        });
        return;
      }
      // No existing order — create one with initial inquiry message
      const createRes = await ordersApi.create({
        listingId: listing.id,
        message: `Hi, I'm interested in "${listing.title}". Is it still available?`,
        contactPreference: 'PHONE',
      });
      if (createRes.data) {
        navigation.navigate('ChatDetail', {
          orderId: createRes.data.id,
          name: listing.sellerName || 'Seller',
          listingTitle: listing.title,
          type: 'buy',
        });
      }
    } catch {
      // fallback: navigate without orderId so user sees error state
      navigation.navigate('ChatDetail', {
        name: listing.sellerName || 'Seller',
        listingTitle: listing.title,
        type: 'buy',
      });
    } finally {
      setChatLoading(false);
    }
  };

  const handleBuy = () => {
    if (!listing) return;
    if (!user) {
      Toast.show({
        type: 'error',
        text1: 'Login Required',
        text2: 'Please login to buy products.',
      });
      return;
    }

    navigation.navigate('Payment', { listingId: listing.id, price: listing.price });
  };

  const fetchListing = useCallback(async () => {
    try {
      const res = await listingsApi.getById(listingId);
      if (res.success && res.data) setListing(res.data);
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    fetchListing();
  }, [fetchListing]);

  const toggleWishlist = () => {
    if (!listing) return;
    if (isFav) {
      removeFromWishlist(listing.id);
    } else {
      addToWishlist(listing);
    }
  };

  const [imgErrors, setImgErrors] = useState<Record<number, boolean>>({});

  if (loading)
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#4D8D40" />
      </View>
    );
  if (!listing) return null;

  // Filter out empty URLs
  const images = (listing?.imageUrls || []).filter((uri) => !!uri);
  const validImages = images.filter((_, i) => !imgErrors[i]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Image Slider */}
        <View style={{ height: IMAGE_HEIGHT, position: 'relative', backgroundColor: '#F5F8EC' }}>
          {validImages.length > 0 ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) =>
                  setImageIndex(Math.round(e.nativeEvent.contentOffset.x / width))
                }>
                {images.map((uri, i) =>
                  imgErrors[i] ? null : (
                    <Image
                      key={i}
                      source={{ uri: formatImageUrl(uri) }}
                      style={{ width, height: IMAGE_HEIGHT }}
                      resizeMode="cover"
                      resizeMethod="resize"
                      onError={() => setImgErrors((prev) => ({ ...prev, [i]: true }))}
                    />
                  )
                )}
              </ScrollView>
              {images.length > 1 && (
                <View style={styles.imageDots}>
                  {images.map((_, i) =>
                    imgErrors[i] ? null : (
                      <View
                        key={i}
                        style={[styles.imageDot, imageIndex === i && styles.imageDotActive]}
                      />
                    )
                  )}
                </View>
              )}
            </>
          ) : (
            <View style={styles.noImage}>
              <Ionicons name="image-outline" size={60} color="#4D8D40" />
              <Text style={{ fontFamily: F.medium, color: '#4D8D40', marginTop: 8, fontSize: 13 }}>
                No images available
              </Text>
            </View>
          )}
        </View>

        {/* New Detailed Layout (OLX Style) */}
        <View style={styles.detailsContainer}>
          {/* Header section */}
          <View style={styles.topSection}>
            <View style={styles.titleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title} numberOfLines={2}>
                  {listing.title}
                </Text>
                <Text style={styles.subtitle}>
                  {formatMaterialName(listing.wasteCategory)} |{' '}
                  {formatMaterialName(listing.wasteSubcategory)}
                  {listing.wasteChildCategory
                    ? ` | ${formatMaterialName(listing.wasteChildCategory)}`
                    : ''}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity onPress={handleShare} style={styles.actionIconBtn}>
                  <Ionicons name="share-social-outline" size={24} color="#1A3124" />
                </TouchableOpacity>
                <TouchableOpacity onPress={toggleWishlist} style={styles.actionIconBtn}>
                  <Ionicons
                    name={isFav ? 'heart' : 'heart-outline'}
                    size={26}
                    color={isFav ? '#E5EDC4' : '#1A3124'}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatPrice(listing.price)}</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.postedLabel}>Posted On</Text>
                <Text style={styles.postedDate}>{formatDate(listing.createdAt)}</Text>
              </View>
            </View>

            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={18} color="#1A3124" />
              <Text style={styles.locationText}>{listing.location}</Text>
            </View>
          </View>

          {/* Product Information */}
          <View style={styles.cardSection}>
            <Text style={styles.sectionHeader}>Product Information</Text>
            <View style={styles.infoTable}>
              <View style={styles.infoTableRow}>
                <Text style={styles.infoTableLabel}>Category</Text>
                <Text style={styles.infoTableValue}>
                  {formatMaterialName(listing.wasteCategory)}
                </Text>
              </View>
              <View style={styles.infoTableRow}>
                <Text style={styles.infoTableLabel}>Subcategory</Text>
                <Text style={styles.infoTableValue}>
                  {formatMaterialName(listing.wasteSubcategory)}
                </Text>
              </View>
              {listing.wasteChildCategory && (
                <View style={styles.infoTableRow}>
                  <Text style={styles.infoTableLabel}>Type</Text>
                  <Text style={styles.infoTableValue}>
                    {formatMaterialName(listing.wasteChildCategory)}
                  </Text>
                </View>
              )}
              <View style={styles.infoTableRow}>
                <Text style={styles.infoTableLabel}>Quantity</Text>
                <Text style={styles.infoTableValue}>
                  {listing.weight} {listing.weightUnit}
                </Text>
              </View>
              <View style={[styles.infoTableRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoTableLabel}>Price Type</Text>
                <Text style={styles.infoTableValue}>
                  {listing.negotiable ? 'Negotiable' : 'Fixed'}
                </Text>
              </View>
            </View>
          </View>

          {/* Description */}
          <View style={styles.cardSection}>
            <Text style={styles.sectionHeader}>Description</Text>
            {listing.description && <Text style={styles.description}>{listing.description}</Text>}
            <TouchableOpacity style={{ marginTop: 8 }}>
              <Text style={styles.viewMoreText}>View More</Text>
            </TouchableOpacity>
          </View>

          {/* Seller Profile */}
          <View style={styles.cardSection}>
            <View style={styles.sellerHeader}>
              <View style={styles.sellerAvatar}>
                <Ionicons name="business" size={32} color="#4D8D40" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.postedByLabel}>Posted by</Text>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <Text style={styles.sellerName}>{listing.sellerName}</Text>
                  {isElite && (
                    <View style={styles.eliteBadge}>
                      <Ionicons name="star" size={9} color="#1A3124" />
                      <Text style={styles.eliteBadgeText}>Elite</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                  <Ionicons name="location" size={12} color="#4D8D40" />
                  <Text style={styles.getDirectionsText}>Get directions</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.memberSinceRow}>
              <Ionicons name="person-outline" size={16} color="#4D8D40" />
              <Text style={styles.memberSinceText}>
                Member Since{' '}
                <Text style={{ fontFamily: F.semiBold, color: '#1A3124' }}>Mar 2023</Text>
              </Text>
            </View>
            <TouchableOpacity
              style={styles.viewSellerBtn}
              onPress={() => setSellerModalVisible(true)}>
              <Text style={styles.viewSellerText}>View seller profile</Text>
              <Ionicons name="chevron-forward" size={18} color="#002f34" />
            </TouchableOpacity>
          </View>

          {/* Ad posted at (Real Map View) */}
          <View style={styles.cardSection}>
            <Text style={styles.sectionHeader}>Ad posted at</Text>
            <TouchableOpacity
              style={styles.staticMapCard}
              onPress={() => {
                Linking.openURL(
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(listing.location)}`
                );
              }}
              activeOpacity={0.85}>
              <View style={styles.staticMapContent}>
                <View style={styles.staticMapPinContainer}>
                  <Ionicons name="location" size={32} color="#4D8D40" />
                </View>
                <Text style={styles.staticMapLocation} numberOfLines={1}>
                  {listing.location}
                </Text>
                <Text style={styles.staticMapHint}>Tap to view directions on Google Maps</Text>

                <View style={styles.staticMapBtn}>
                  <Ionicons
                    name="navigate-outline"
                    size={16}
                    color="#fff"
                    style={{ marginRight: 6 }}
                  />
                  <Text style={styles.staticMapBtnText}>Get Directions</Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>

          {/* Footer Meta */}
          <View style={styles.footerMeta}>
            <TouchableOpacity onPress={() => setReportModalVisible(true)} style={styles.reportBtn}>
              <Ionicons name="flag-outline" size={16} color="#1A3124" style={{ marginRight: 8 }} />
              <Text style={styles.reportBtnText}>Report AD</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Action Bar (Chat / Call) - Hide if it's the user's own listing */}
      {String(listing.sellerId) !== String(user?.userId) && (
        <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.actionRow}>
            {mobileBuyNowDisabled ? (
              <>
                <TouchableOpacity
                  onPress={handleChat}
                  style={styles.actionBtnOutline}
                  disabled={chatLoading}>
                  {chatLoading ? (
                    <ActivityIndicator size="small" color="#002f34" style={{ marginRight: 8 }} />
                  ) : (
                    <Ionicons
                      name="chatbubbles-outline"
                      size={20}
                      color="#002f34"
                      style={{ marginRight: 8 }}
                    />
                  )}
                  <Text style={styles.actionBtnOutlineText}>Chat</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleCallSeller} style={styles.actionBtnSolid}>
                  <Ionicons name="call" size={20} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.actionBtnSolidText}>Call Seller</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  onPress={handleChat}
                  style={styles.actionBtnOutline}
                  disabled={chatLoading}>
                  {chatLoading ? (
                    <ActivityIndicator size="small" color="#002f34" style={{ marginRight: 8 }} />
                  ) : (
                    <Ionicons
                      name="chatbubbles-outline"
                      size={20}
                      color="#002f34"
                      style={{ marginRight: 8 }}
                    />
                  )}
                  <Text style={styles.actionBtnOutlineText}>Chat</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleBuy} style={styles.actionBtnSolid}>
                  <Ionicons name="cart-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.actionBtnSolidText}>Buy</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      )}

      {/* Seller Profile Modal */}
      <Modal
        visible={sellerModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSellerModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Seller Profile</Text>
              <TouchableOpacity onPress={() => setSellerModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalProfileInfo}>
              <View style={styles.modalAvatar}>
                <Ionicons name="business" size={40} color="#4D8D40" />
              </View>
              <Text style={styles.modalSellerName}>{listing.sellerName}</Text>
              {isElite && (
                <View style={[styles.eliteBadge, { marginTop: 6 }]}>
                  <Ionicons name="star" size={10} color="#1A3124" />
                  <Text style={styles.eliteBadgeText}>Elite Seller</Text>
                </View>
              )}
              <Text style={styles.modalMemberSince}>Member Since Mar 2023</Text>
            </View>

            <View style={styles.modalStats}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>12</Text>
                <Text style={styles.statLabel}>Ads</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>4.8</Text>
                <Text style={styles.statLabel}>Rating</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>150</Text>
                <Text style={styles.statLabel}>Followers</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.modalContactBtn} onPress={handleChat}>
              <Ionicons name="chatbubble-ellipses-outline" size={20} color="#fff" />
              <Text style={styles.modalContactText}>Send Message</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Report Ad Modal */}
      <Modal
        visible={reportModalVisible}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setReportModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="alert-circle" size={24} color="#1A3124" />
                <Text style={styles.modalTitle}>Report Listing</Text>
              </View>
              <TouchableOpacity onPress={() => setReportModalVisible(false)}>
                <Ionicons name="close" size={24} color="#1A3124" />
              </TouchableOpacity>
            </View>

            <Text
              style={{
                fontFamily: F.medium,
                fontSize: 13,
                color: '#1A3124',
                marginBottom: 16,
                lineHeight: 18,
              }}>
              Help us keep the Rekore marketplace safe and credible. Why are you reporting this
              listing?
            </Text>

            <ScrollView
              style={{ maxHeight: 180, marginBottom: 16 }}
              showsVerticalScrollIndicator={false}>
              {[
                'Not credible / Incorrect information',
                'Spam or misleading content',
                'Duplicate listing',
                'Expired / Already sold',
                'Inappropriate behavior or content',
              ].map((reason) => {
                const isSelected = reportReason === reason;
                return (
                  <TouchableOpacity
                    key={reason}
                    onPress={() => setReportReason(reason)}
                    style={[styles.reasonOption, isSelected && styles.reasonOptionSelected]}>
                    <View style={[styles.radio, isSelected && styles.radioSelected]}>
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <Text style={[styles.reasonText, isSelected && styles.reasonTextSelected]}>
                      {reason}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text
              style={{
                fontFamily: F.bold,
                fontSize: 11,
                color: '#4D8D40',
                textTransform: 'uppercase',
                marginBottom: 8,
              }}>
              Additional Details (Optional)
            </Text>

            <TextInput
              value={reportDescription}
              onChangeText={setReportDescription}
              placeholder="Describe why this listing is not credible..."
              placeholderTextColor="#4D8D40"
              multiline
              numberOfLines={3}
              style={styles.textarea}
            />

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
              <TouchableOpacity
                onPress={() => {
                  setReportModalVisible(false);
                  setReportReason('');
                  setReportDescription('');
                }}
                style={{
                  flex: 1,
                  height: 48,
                  borderRadius: 24,
                  borderWidth: 1,
                  borderColor: '#4D8D40',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text style={{ fontFamily: F.bold, fontSize: 14, color: '#1A3124' }}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={submitReport}
                disabled={isReporting}
                style={{
                  flex: 1,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: '#1A3124',
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: '#1A3124',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.2,
                  shadowRadius: 8,
                  elevation: 3,
                }}>
                <Text style={{ fontFamily: F.bold, fontSize: 14, color: '#fff' }}>
                  {isReporting ? 'Submitting...' : 'Submit'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' },
  noImage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageDots: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  imageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(192, 212, 76,0.5)' },
  imageDotActive: { backgroundColor: '#F5F8EC', width: 18 },
  navHeader: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(192, 212, 76,0.95)',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  pagination: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  dot: { height: 6, borderRadius: 3, marginHorizontal: 3 },
  dotActive: { width: 16, backgroundColor: '#F5F8EC' },
  dotInactive: { width: 6, backgroundColor: 'rgba(192, 212, 76,0.5)' },

  detailsContainer: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16 },
  topSection: {
    backgroundColor: '#F5F8EC',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: { fontFamily: F.bold, fontSize: 18, color: '#1A3124', marginBottom: 4, lineHeight: 26 },
  subtitle: { fontFamily: F.medium, fontSize: 13, color: '#1A3124' },
  actionIconBtn: {
    width: 44,
    height: 44,
    backgroundColor: '#F5F8EC',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  heartBtn: { padding: 4 },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 12,
  },
  price: { fontFamily: F.extraBold, fontSize: 26, color: '#1A3124' },
  postedLabel: { fontFamily: F.regular, fontSize: 10, color: '#4D8D40', textAlign: 'right' },
  postedDate: { fontFamily: F.semiBold, fontSize: 12, color: '#1A3124' },
  locationRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  locationText: { fontFamily: F.regular, fontSize: 13, color: '#1A3124', marginLeft: 6 },

  cardSection: {
    backgroundColor: '#F5F8EC',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionHeader: { fontFamily: F.bold, fontSize: 16, color: '#1A3124', marginBottom: 16 },

  accordionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoTable: { borderWidth: 1, borderColor: '#4D8D40', borderRadius: 10, overflow: 'hidden' },
  infoTableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  infoTableLabel: { fontFamily: F.regular, fontSize: 14, color: '#1A3124', flex: 1 },
  infoTableValue: {
    fontFamily: F.medium,
    fontSize: 14,
    color: '#1A3124',
    flex: 1,
    textAlign: 'right',
  },

  description: { fontFamily: F.regular, fontSize: 14, color: '#1A3124', lineHeight: 22 },
  viewMoreText: { fontFamily: F.bold, fontSize: 14, color: '#4D8D40' },

  sellerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
    paddingBottom: 16,
    marginBottom: 16,
  },
  sellerAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#E5EDC4',
  },
  postedByLabel: { fontFamily: F.regular, fontSize: 11, color: '#4D8D40', marginBottom: 2 },
  sellerName: { fontFamily: F.bold, fontSize: 16, color: '#1A3124', textTransform: 'uppercase' },
  getDirectionsText: { fontFamily: F.semiBold, fontSize: 12, color: '#4D8D40', marginLeft: 4 },
  memberSinceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  memberSinceText: { fontFamily: F.regular, fontSize: 13, color: '#1A3124', marginLeft: 8 },
  viewSellerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#4D8D40',
  },
  viewSellerText: { fontFamily: F.bold, fontSize: 15, color: '#1A3124' },

  staticMapCard: {
    height: 180,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#F5F8EC',
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: '#4D8D40',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  staticMapContent: { alignItems: 'center', justifyContent: 'center' },
  staticMapPinContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  staticMapLocation: { fontFamily: F.bold, fontSize: 15, color: '#1A3124', marginBottom: 2 },
  staticMapHint: { fontFamily: F.regular, fontSize: 12, color: '#1A3124', marginBottom: 12 },
  staticMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4D8D40',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  staticMapBtnText: { fontFamily: F.bold, color: '#fff', fontSize: 13 },

  footerMeta: { alignItems: 'center', justifyContent: 'center', marginTop: 24, marginBottom: 12 },
  adIdText: { fontFamily: F.semiBold, fontSize: 12, color: '#4D8D40' },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#1A3124',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
  },
  reportBtnText: { fontFamily: F.bold, color: '#1A3124', fontSize: 14 },

  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F5F8EC',
    borderTopWidth: 1,
    borderTopColor: '#4D8D40',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#1A3124',
    borderRadius: 12,
    backgroundColor: '#F5F8EC',
  },
  actionBtnOutlineText: { fontFamily: F.bold, color: '#1A3124', fontSize: 15 },
  actionBtnSolid: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: '#4D8D40',
    borderRadius: 12,
  },
  actionBtnSolidText: { fontFamily: F.bold, color: '#fff', fontSize: 15 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(26, 49, 36,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#F5F8EC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: { fontFamily: F.bold, fontSize: 18, color: '#1A3124' },
  modalProfileInfo: { alignItems: 'center', marginBottom: 32 },
  modalAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5EDC4',
  },
  modalSellerName: { fontFamily: F.bold, fontSize: 20, color: '#1A3124', marginBottom: 4 },
  modalMemberSince: { fontFamily: F.regular, fontSize: 14, color: '#1A3124' },
  modalStats: {
    flexDirection: 'row',
    backgroundColor: '#F5F8EC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 32,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: F.bold, fontSize: 18, color: '#1A3124' },
  statLabel: { fontFamily: F.regular, fontSize: 12, color: '#1A3124', marginTop: 2 },
  statDivider: { width: 1, height: '100%', backgroundColor: '#4D8D40' },
  modalContactBtn: {
    backgroundColor: '#4D8D40',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  modalContactText: { fontFamily: F.bold, color: '#fff', fontSize: 16 },

  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4D8D40',
    marginBottom: 8,
    gap: 12,
  },
  reasonOptionSelected: { borderColor: '#FEE2E2', backgroundColor: '#FEF2F2' },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#4D8D40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: '#1A3124' },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#1A3124' },
  reasonText: { fontFamily: F.semiBold, fontSize: 13, color: '#1A3124' },
  reasonTextSelected: { color: '#991B1B' },
  textarea: {
    height: 80,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4D8D40',
    backgroundColor: '#F5F8EC',
    padding: 12,
    fontFamily: F.medium,
    fontSize: 13,
    color: '#1A3124',
    textAlignVertical: 'top',
  },
  eliteBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A3124',
    borderColor: '#FCD34D',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  eliteBadgeText: {
    fontFamily: F.extraBold,
    fontSize: 10,
    color: '#B45309',
    letterSpacing: 0.4,
  },
});
