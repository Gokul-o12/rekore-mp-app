import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StatusBar,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ordersApi } from '@/api/orders.api';
import type { Order } from '@/types';
import { F } from '@/theme/typography';
import { useNotificationStore } from '@/store/notification.store';

const POLL_INTERVAL_MS = 10000;

type Tab = 'buy' | 'sell';

function AvatarCircle({ name, size = 46 }: { name: string; size?: number }) {
  const GREEN_COLORS = ['#4D8D40', '#1A3124', '#3E7835', '#2A5222', '#5A9C4C'];
  const charCodeSum = Array.from(name || '').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const color = GREEN_COLORS[charCodeSum % GREEN_COLORS.length];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + '15',
        borderWidth: 1.5,
        borderColor: color + '40',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ionicons name="person" size={size * 0.48} color={color} />
    </View>
  );
}

function formatOrderTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffDays === 0)
      return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return d.toLocaleDateString('en-IN', { weekday: 'short' });
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

const STATUS_COLOR: Record<string, string> = {
  PENDING: '#1A3124',
  CONFIRMED: '#4D8D40',
  COMPLETED: '#3B82F6',
  CANCELLED: '#1A3124',
};

function OrderCard({ order, type, onPress }: { order: Order; type: Tab; onPress: () => void }) {
  const contactName = type === 'buy' ? order.sellerName || 'Seller' : order.buyerName || 'Buyer';
  const preview = order.message || 'Tap to view conversation';
  const statusColor = STATUS_COLOR[order.status] ?? '#4D8D40';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <AvatarCircle name={contactName} />

      <View style={styles.cardBody}>
        {/* Row 1: name + time */}
        <View style={styles.cardRow}>
          <Text style={styles.cardName} numberOfLines={1}>
            {contactName}
          </Text>
          <Text style={styles.cardTime}>{formatOrderTime(order.updatedAt)}</Text>
        </View>

        {/* Row 2: listing title */}
        <View style={styles.cardListingRow}>
          <Ionicons name="cube-outline" size={11} color="#4D8D40" />
          <Text style={styles.cardListing} numberOfLines={1}>
            {order.listingTitle}
          </Text>
        </View>

        {/* Row 3: preview + status */}
        <View style={styles.cardRow}>
          <Text style={styles.cardMsg} numberOfLines={1}>
            {preview}
          </Text>
          <View style={[styles.statusPill, { backgroundColor: statusColor + '18' }]}>
            <Text style={[styles.statusPillText, { color: statusColor }]}>{order.status}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function MessagesScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  const [activeTab, setActiveTab] = useState<Tab>('buy');
  const [buyOrders, setBuyOrders] = useState<Order[]>([]);
  const [sellOrders, setSellOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const tabAutoSelected = useRef(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [sentRes, receivedRes] = await Promise.all([
        ordersApi.getSent({ page: 0, size: 50 }),
        ordersApi.getReceived({ page: 0, size: 50 }),
      ]);
      const sent = sentRes.data?.content ?? [];
      const received = receivedRes.data?.content ?? [];
      setBuyOrders(sent);
      setSellOrders(received);

      if (!tabAutoSelected.current) {
        tabAutoSelected.current = true;
        if (received.length > 0 && sent.length === 0) setActiveTab('sell');
      }

      // Keep unread message notifications badge count fresh
      useNotificationStore.getState().fetchUnreadCount();
    } catch {
      // keep stale data on network error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      loadOrders();
      pollRef.current = setInterval(() => loadOrders(true), POLL_INTERVAL_MS);
    } else {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    }
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [isFocused, loadOrders]);

  const openOrder = (order: Order) => {
    const contactName =
      activeTab === 'buy' ? order.sellerName || 'Seller' : order.buyerName || 'Buyer';
    navigation.navigate('ChatDetail', {
      orderId: order.id,
      name: contactName,
      listingTitle: order.listingTitle,
      type: activeTab,
    });
  };

  const data = activeTab === 'buy' ? buyOrders : sellOrders;
  const buyCount = buyOrders.length;
  const sellCount = sellOrders.length;
  // bottom padding = tab bar height (60) + device bottom inset
  const bottomPad = 60 + insets.bottom + 8;

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ backgroundColor: '#1A3124' }} edges={['top']} />
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* ── Header ────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        {buyCount + sellCount > 0 && (
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>{buyCount + sellCount}</Text>
          </View>
        )}
      </View>

      {/* ── Pill Tabs ─────────────────────────────────────────── */}
      <View style={styles.tabContainer}>
        <View style={styles.tabPillWrapper}>
          {(['buy', 'sell'] as Tab[]).map((tab) => {
            const isActive = activeTab === tab;
            const count = tab === 'buy' ? buyCount : sellCount;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, isActive && styles.tabPillActive]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.8}>
                <Ionicons
                  name={
                    tab === 'buy'
                      ? isActive
                        ? 'bag'
                        : 'bag-outline'
                      : isActive
                        ? 'pricetag'
                        : 'pricetag-outline'
                  }
                  size={15}
                  color={isActive ? '#E5EDC4' : '#1A3124'}
                  style={{ marginRight: 5 }}
                />
                <Text style={[styles.tabPillText, isActive && styles.tabPillTextActive]}>
                  {tab === 'buy' ? 'Buying' : 'Selling'}
                </Text>
                {count > 0 && (
                  <View
                    style={[
                      styles.tabCount,
                      isActive ? styles.tabCountActive : styles.tabCountInactive,
                    ]}>
                    <Text
                      style={[
                        styles.tabCountText,
                        isActive ? styles.tabCountTextActive : styles.tabCountTextInactive,
                      ]}>
                      {count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ── Content ───────────────────────────────────────────── */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#4D8D40" />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      ) : data.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name={activeTab === 'buy' ? 'bag-outline' : 'pricetag-outline'}
              size={40}
              color="#4D8D40"
            />
          </View>
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySub}>
            {activeTab === 'buy'
              ? 'Tap Chat on any listing to start a conversation with a seller.'
              : "When buyers are interested in your listings, they'll message you here."}
          </Text>
          {activeTab === 'buy' && (
            <TouchableOpacity
              style={styles.browseBtn}
              onPress={() => navigation.navigate('Explore')}>
              <Ionicons name="search-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.browseBtnText}>Browse Listings</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingTop: 6, paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => null}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadOrders(true);
              }}
              colors={['#4D8D40']}
              tintColor="#4D8D40"
            />
          }
          renderItem={({ item }) => (
            <OrderCard order={item} type={activeTab} onPress={() => openOrder(item)} />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#1A3124',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  headerTitle: {
    flex: 1,
    fontFamily: F.black,
    fontSize: 24,
    color: '#E5EDC4',
    letterSpacing: -0.5,
  },
  headerBadge: {
    backgroundColor: '#4D8D40',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  headerBadgeText: { fontFamily: F.extraBold, color: '#E5EDC4', fontSize: 12 },

  // Pill tabs
  tabContainer: {
    backgroundColor: '#1A3124',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  tabPillWrapper: {
    flexDirection: 'row',
    backgroundColor: '#4D8D40',
    borderRadius: 12,
    padding: 4,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 0,
  },
  tabPillActive: {
    backgroundColor: '#1A3124',
    shadowColor: '#1A3124',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  tabPillText: { fontFamily: F.bold, fontSize: 13, color: '#1A3124' },
  tabPillTextActive: { color: '#E5EDC4' },
  tabCount: {
    marginLeft: 6,
    borderRadius: 8,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  tabCountActive: { backgroundColor: '#F5F8EC' },
  tabCountInactive: { backgroundColor: '#4D8D40' },
  tabCountText: { fontFamily: F.black, fontSize: 10 },
  tabCountTextActive: { color: '#1A3124' },
  tabCountTextInactive: { color: '#1A3124' },

  // Card
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  cardBody: { flex: 1, marginLeft: 12 },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  cardName: {
    flex: 1,
    fontFamily: F.bold,
    fontSize: 15,
    color: '#1A3124',
    marginRight: 8,
  },
  cardTime: { fontFamily: F.medium, fontSize: 11, color: '#4D8D40' },
  cardListingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  cardListing: {
    fontFamily: F.semiBold,
    fontSize: 12,
    color: '#4D8D40',
    flex: 1,
  },
  cardMsg: {
    flex: 1,
    fontFamily: F.regular,
    fontSize: 13,
    color: '#4D8D40',
    marginRight: 8,
  },
  statusPill: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  statusPillText: { fontFamily: F.bold, fontSize: 10 },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { fontFamily: F.medium, fontSize: 13, color: '#4D8D40' },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  emptyIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#E5EDC4',
  },
  emptyTitle: {
    fontFamily: F.extraBold,
    fontSize: 19,
    color: '#1A3124',
    marginBottom: 10,
  },
  emptySub: {
    fontFamily: F.regular,
    fontSize: 14,
    color: '#1A3124',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  browseBtn: {
    backgroundColor: '#4D8D40',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  browseBtnText: { fontFamily: F.extraBold, color: '#fff', fontSize: 14 },
});
