import React, { useCallback, useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Image,
  Dimensions,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { listingsApi } from '@/api/listings.api';
import { categoriesApi, CategoryTree } from '@/api/categories.api';
import { eventsApi, EventItem } from '@/api/events.api';
import { useAuthStore } from '@/store/auth.store';
import { ListingCard } from '@/components/ListingCard';
import type { Listing } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { EventsCarouselSkeleton } from '@/components/skeletons/EventsCarouselSkeleton';
import { ListingGridSkeleton } from '@/components/skeletons/ListingGridSkeleton';
import { useWishlistStore } from '@/store/wishlist.store';
import { useNotificationStore } from '@/store/notification.store';
import * as Location from 'expo-location';
import { F } from '@/theme/typography';

const STATIC_CATEGORIES = [
  { name: 'Waste', key: 'waste' },
  { name: 'Products', key: 'products' },
  { name: 'Services', key: 'services' },
  { name: 'Machines', key: 'machinaries' },
  { name: 'Show All', key: 'all' },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const EVENT_CARD_WIDTH = SCREEN_WIDTH * (410 / 440);
const EVENT_CARD_GAP = SCREEN_WIDTH * (12 / 440);
const EVENT_CARD_FULL_WIDTH = EVENT_CARD_WIDTH + EVENT_CARD_GAP;

const categoryImages: { [key: string]: any } = {
  waste: require('../../../assets/category-waste.png'),
  products: require('../../../assets/category-products.png'),
  services: require('../../../assets/category-services.png'),
  machinaries: require('../../../assets/category-machines.png'),
  all: require('../../../assets/category-all.png'),
};

export function HomeScreen() {
  const navigation = useNavigation<any>();
  const user = useAuthStore((s) => s.user);

  const [listings, setListings] = useState<Listing[]>([]);
  const [categoriesTree, setCategoriesTree] = useState<CategoryTree[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState('Locating...');
  const wishlistCount = useWishlistStore((s) => s.wishlist.length);
  const notifCount = useNotificationStore((s) => s.unreadCount);
  const fetchNotifications = useNotificationStore((s) => s.fetchUnreadCount);

  // Events section states
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [activeEventIndex, setActiveEventIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Auto pagination for events
  useEffect(() => {
    if (events.length <= 1) return;
    const maxItems = Math.min(events.length, 6);
    const intervalId = setInterval(() => {
      setActiveEventIndex((currentIndex) => {
        const nextIndex = (currentIndex + 1) % maxItems;
        scrollViewRef.current?.scrollTo({
          x: nextIndex * EVENT_CARD_FULL_WIDTH,
          animated: true,
        });
        return nextIndex;
      });
    }, 40000); // 40 seconds
    return () => clearInterval(intervalId);
  }, [events]);

  const fetchData = useCallback(
    async (silent = false) => {
      if (!silent) {
        setLoading(true);
        setEventsLoading(true);
      }

      // Fetch each data source independently so partial failures don't block everything
      try {
        const lRes = await listingsApi.search({ page: 0, size: 40 });
        if (lRes.success && lRes.data) {
          const content = lRes.data.content || [];
          if (user?.userId) {
            setListings(
              content.filter(
                (item: any) => String(item.seller?.id || item.sellerId) !== String(user.userId)
              )
            );
          } else {
            setListings(content);
          }
        }
      } catch (e: any) {
        console.log('Listings fetch error:', e?.message || e);
      }

      try {
        const catRes = await categoriesApi.getTree();
        if (catRes.success && catRes.data) {
          setCategoriesTree(catRes.data);
        }
      } catch (e: any) {
        console.log('Categories fetch error:', e?.message || e);
      }

      try {
        const fetchedEvents = await eventsApi.fetchEvents();
        setEvents(fetchedEvents);
      } catch (e: any) {
        console.log('Events fetch error:', e?.message || e);
      }

      setLoading(false);
      setRefreshing(false);
      setEventsLoading(false);
    },
    [user?.userId]
  );

  useFocusEffect(
    useCallback(() => {
      fetchData(true);
      fetchNotifications();
    }, [fetchData, fetchNotifications])
  );

  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({});
          const geo = await Location.reverseGeocodeAsync({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          });
          if (geo.length > 0) {
            const p = geo[0];
            setUserLocation(`${p.city || p.district || ''}${p.region ? `, ${p.region}` : ''}`);
          } else {
            setUserLocation('Location unavailable');
          }
        } else {
          setUserLocation('India');
        }
      } catch {
        setUserLocation('India');
      }
    };
    fetchLocation();
  }, []);

  const handleScroll = (event: any) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / EVENT_CARD_FULL_WIDTH);
    setActiveEventIndex(index);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#11301E" />
      <SafeAreaView style={{ backgroundColor: '#11301E' }} edges={['top']} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Image
            source={require('../../../assets/rekore-header-logo-cropped.png')}
            style={styles.logoImage}
            resizeMode="stretch"
          />
          <View style={styles.locationRow}>
            <Ionicons name="location-sharp" size={13} color="#C0D44C" />
            <Text style={styles.locationText}>{userLocation}</Text>
          </View>
        </View>

        <View style={styles.searchRow}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Explore')}
            style={styles.searchBar}
            activeOpacity={0.9}>
            <Ionicons name="search" size={18} color="#3A7C23" />
            <Text style={styles.searchText} numberOfLines={1}>
              Search materials, scrap, waste...
            </Text>
            <View style={styles.searchDivider} />
            <Ionicons name="options-outline" size={18} color="#3A7C23" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerIconBtn, { marginLeft: SCREEN_WIDTH * (21 / 440) }]}
            onPress={() => navigation.navigate('Wishlist')}>
            <Ionicons name="heart-outline" size={22} color="#FFFFFF" />
            {wishlistCount > 0 && (
              <View style={styles.iconBadge}>
                <Text style={styles.iconBadgeText}>{wishlistCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerIconBtn, { marginLeft: SCREEN_WIDTH * (29 / 440) }]}
            onPress={() => navigation.navigate('Messages')}>
            <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
            {notifCount > 0 && (
              <View style={styles.iconBadge}>
                <Text style={styles.iconBadgeText}>{notifCount > 99 ? '99+' : notifCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Category Section in Header */}
        <View style={styles.categorySection}>
          {STATIC_CATEGORIES.map((item) => {
            const treeCat = categoriesTree.find((c) => {
              const cn = c.name.toLowerCase();
              if (item.key === 'waste' && cn === 'waste') return true;
              if (item.key === 'products' && (cn === 'products' || cn === 'product')) return true;
              if (item.key === 'services' && (cn === 'services' || cn === 'service')) return true;
              if (
                item.key === 'machinaries' &&
                (cn === 'machinaries' ||
                  cn === 'machinery' ||
                  cn === 'machines' ||
                  cn === 'machine')
              )
                return true;
              return false;
            });

            return (
              <TouchableOpacity
                key={item.key}
                style={styles.categoryChip}
                onPress={() => {
                  if (item.key === 'all') {
                    navigation.navigate('Categories', { initialTab: 'ALL' });
                  } else if (treeCat) {
                    navigation.navigate('Categories', { initialTab: treeCat.name });
                  } else {
                    navigation.navigate('Categories', { initialTab: item.name });
                  }
                }}>
                <View style={styles.categoryIcon}>
                  <Image
                    source={categoryImages[item.key]}
                    style={styles.categoryIconImage}
                    resizeMode="contain"
                  />
                </View>
                <Text style={styles.categoryLabel}>{item.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchData(true);
            }}
            tintColor="#4D8D40"
            colors={['#4D8D40']}
          />
        }>
        {/* Events Carousel */}
        <View style={styles.eventsSection}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.sectionIconBox}>
                <Ionicons name="calendar" size={14} color="#4D8D40" />
              </View>
              <Text style={styles.sectionTitle}>TWMF Events</Text>
            </View>
            <TouchableOpacity
              style={styles.seeAllBtn}
              onPress={() => Linking.openURL('https://docs.twmf.org/events')}>
              <Text style={styles.seeAll}>See all</Text>
              <Ionicons name="chevron-forward" size={13} color="#4D8D40" />
            </TouchableOpacity>
          </View>

          {eventsLoading ? (
            <View style={styles.eventsLoadingBox}>
              <EventsCarouselSkeleton count={2} />
            </View>
          ) : events.length === 0 ? (
            <View style={styles.eventsEmptyBox}>
              <Text style={styles.eventsEmptyText}>No events available.</Text>
            </View>
          ) : (
            <View>
              <ScrollView
                ref={scrollViewRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={EVENT_CARD_FULL_WIDTH}
                snapToAlignment="start"
                contentContainerStyle={styles.eventsScrollContainer}
                onScroll={handleScroll}
                scrollEventThrottle={16}>
                {events.slice(0, 6).map((event, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.eventCard}
                    onPress={() => Linking.openURL(event.link)}
                    activeOpacity={0.9}>
                    {event.imageUrl ? (
                      <Image source={{ uri: event.imageUrl }} style={styles.eventImage} />
                    ) : (
                      <View style={styles.eventImagePlaceholder}>
                        <Ionicons name="calendar-outline" size={40} color="#4D8D40" />
                      </View>
                    )}
                    <View style={styles.eventInfo}>
                      <View style={styles.eventHeaderRow}>
                        <View style={styles.eventBadge}>
                          <Ionicons name="ribbon-outline" size={9} color="#137333" />
                          <Text style={styles.eventBadgeText}>TWMF EVENT</Text>
                        </View>
                        <View style={styles.eventDateRow}>
                          <Ionicons name="calendar-outline" size={11} color="#5F6368" />
                          <Text style={styles.eventDate}>{event.formattedDate}</Text>
                        </View>
                      </View>
                      <Text style={styles.eventTitle} numberOfLines={2}>
                        {event.title}
                      </Text>
                      <Text style={styles.eventDesc} numberOfLines={2}>
                        {event.description}
                      </Text>
                      <View style={styles.eventFooter}>
                        <Ionicons name="globe-outline" size={13} color="#4D8D40" />
                        <Text style={styles.eventReadMore}>View Details</Text>
                        <Ionicons name="arrow-forward" size={14} color="#4D8D40" />
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {events.slice(0, 6).length > 1 && (
                <View style={styles.paginationContainer}>
                  {events.slice(0, 6).map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.paginationDot,
                        activeEventIndex === i ? styles.paginationDotActive : null,
                      ]}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        {/* Listings Section */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionIconBox}>
              <Ionicons name="layers" size={14} color="#4D8D40" />
            </View>
            <Text style={styles.sectionTitle}>Fresh Listings</Text>
          </View>
          <TouchableOpacity
            style={styles.seeAllBtn}
            onPress={() => navigation.navigate('Explore')}>
            <Text style={styles.seeAll}>See all</Text>
            <Ionicons name="chevron-forward" size={13} color="#4D8D40" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ListingGridSkeleton count={6} />
          </View>
        ) : listings.length === 0 ? (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="cube-outline" size={36} color="#4D8D40" />
            </View>
            <Text style={styles.emptyTitle}>No listings yet</Text>
            <Text style={styles.emptySub}>Be the first to post a material listing on Rekore.</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate('Sell')}>
              <Text style={styles.emptyBtnText}>Post a Listing</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.grid}>
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                onPress={() => navigation.navigate('ListingDetail', { listingId: item.id })}
              />
            ))}
          </View>
        )}

        <View style={{ height: 80 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6F8' },
  scrollView: { backgroundColor: '#F5F6F8' },

  // Header
  header: {
    backgroundColor: '#11301E',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingLeft: SCREEN_WIDTH * (19 / 440),
    paddingRight: SCREEN_WIDTH * (19 / 440),
    paddingTop: SCREEN_WIDTH * (50 / 440),
    paddingBottom: SCREEN_WIDTH * (34 / 440),
  },
  logoImage: {
    width: SCREEN_WIDTH * (149 / 440),
    height: SCREEN_WIDTH * (34 / 440),
  },
  categoryIconImage: {
    width: 32,
    height: 32,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: SCREEN_WIDTH * (3 / 440),
  },
  locationText: {
    fontFamily: F.semiBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: SCREEN_WIDTH * (9 / 440),
    paddingRight: SCREEN_WIDTH * (25 / 440),
    marginBottom: SCREEN_WIDTH * (32 / 440),
  },
  searchBar: {
    flex: 1,
    height: 48,
    backgroundColor: '#F6F7F4',
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  searchDivider: {
    width: 1,
    height: 20,
    backgroundColor: '#C8D8C0',
    marginHorizontal: 2,
  },
  searchText: {
    fontFamily: F.regular,
    fontSize: 14,
    color: '#3A7C23',
    flex: 1,
  },
  headerIconBtn: { position: 'relative', padding: 4 },
  iconBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#4D8D40',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#11301E',
  },
  iconBadgeText: { fontFamily: F.bold, color: '#FFFFFF', fontSize: 9 },

  // Categories
  categorySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SCREEN_WIDTH * (8 / 440),
    paddingTop: 0,
    paddingBottom: 16,
    backgroundColor: '#11301E',
  },
  categoryChip: { alignItems: 'center', flex: 1 },
  categoryIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#11301E',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryLabel: {
    fontFamily: F.bold,
    fontSize: 11,
    color: '#FFFFFF',
    textAlign: 'center',
  },

  // Events Section
  eventsSection: {
    marginBottom: 8,
  },
  eventsLoadingBox: {
    paddingBottom: 12,
  },
  eventsLoadingText: {
    fontFamily: F.medium,
    fontSize: 13,
    color: '#4D8D40',
  },
  eventsEmptyBox: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventsEmptyText: {
    fontFamily: F.medium,
    fontSize: 13,
    color: '#1A3124',
  },
  eventsScrollContainer: {
    paddingHorizontal: SCREEN_WIDTH * (10 / 440),
    paddingBottom: 8,
  },
  eventCard: {
    width: EVENT_CARD_WIDTH,
    marginRight: EVENT_CARD_GAP,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  eventImage: {
    width: '100%',
    height: 160,
    resizeMode: 'cover',
  },
  eventImagePlaceholder: {
    width: '100%',
    height: 160,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventInfo: {
    padding: 16,
    backgroundColor: '#e5edc4',
  },
  eventHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  eventBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventBadgeText: {
    fontFamily: F.bold,
    fontSize: 9,
    color: '#137333',
    letterSpacing: 0.5,
  },
  eventDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventDate: {
    fontFamily: F.regular,
    fontSize: 11,
    color: '#5F6368',
  },
  eventTitle: {
    fontFamily: F.bold,
    fontSize: 15,
    color: '#111827',
    marginBottom: 6,
    lineHeight: 20,
  },
  eventDesc: {
    fontFamily: F.regular,
    fontSize: 13,
    color: '#5F6368',
    lineHeight: 18,
    marginBottom: 12,
  },
  eventFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventReadMore: {
    fontFamily: F.bold,
    fontSize: 13,
    color: '#4D8D40',
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4D8D40',
  },
  paginationDotActive: {
    width: 16,
    backgroundColor: '#4D8D40',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SCREEN_WIDTH * (10 / 440),
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#E5EDC4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontFamily: F.bold, fontSize: 18, color: '#111827' },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAll: { fontFamily: F.semiBold, fontSize: 14, color: '#4D8D40' },

  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: SCREEN_WIDTH * (10 / 440),
  },

  // Loading
  loadingBox: {
    paddingBottom: 24,
  },
  loadingText: {
    fontFamily: F.medium,
    fontSize: 14,
    color: '#4D8D40',
  },

  // Empty state
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: '#E5EDC4',
  },
  emptyTitle: {
    fontFamily: F.bold,
    fontSize: 18,
    color: '#1A3124',
    marginBottom: 8,
  },
  emptySub: {
    fontFamily: F.regular,
    fontSize: 14,
    color: '#1A3124',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  emptyBtn: {
    backgroundColor: '#4D8D40',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  emptyBtnText: { fontFamily: F.bold, color: '#fff', fontSize: 14 },
});
