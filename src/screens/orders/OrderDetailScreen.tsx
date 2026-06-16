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
  TextInput,
  Modal,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { useNavigation, useRoute } from '@react-navigation/native';
import { ordersApi } from '@/api/orders.api';
import { useAuthStore } from '@/store/auth.store';
import type { Order } from '@/types';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

function formatPrice(price?: number): string {
  if (price === undefined) return 'N/A';
  try {
    return '₹' + price.toFixed(0).replace(/(\d)(?=(\d{2})+\d$)/g, '$1,');
  } catch (e) {
    return '₹' + price;
  }
}

export function OrderDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { orderId, viewAs } = route.params as { orderId: number; viewAs: 'buyer' | 'seller' };
  const user = useAuthStore((s) => s.user);
  const insets = useSafeAreaInsets();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ordersApi.getById(orderId);
      if (res.success && res.data) setOrder(res.data);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleStatusUpdate = async (status: string) => {
    setUpdatingStatus(true);
    try {
      const res = await ordersApi.updateStatus(orderId, status);
      if (res.success && res.data) {
        setOrder(res.data);
        Toast.show({ type: 'success', text1: `Order ${status.toLowerCase()}` });
      }
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading)
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#1A3124" />
      </View>
    );
  if (!order) return null;

  const isSeller = viewAs === 'seller' || String(user?.userId) === String(order.sellerId);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Flipkart Style Toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#E5EDC4" />
        </TouchableOpacity>
        <Text style={styles.toolbarTitle}>Order Details</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}>
        {/* Status Tracker Bar */}
        <View style={styles.statusSection}>
          <Text style={styles.orderId}>ID: #{order.id}</Text>
          <View style={styles.statusRow}>
            <View style={styles.statusDot} />
            <Text style={styles.statusLabel}>{order.status}</Text>
          </View>
        </View>

        <View style={styles.itemCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{order.listingTitle}</Text>
            <Text style={styles.itemPrice}>{formatPrice(order.listingPrice)}</Text>
          </View>
          {order.listingImageUrl ? (
            <Image source={{ uri: order.listingImageUrl }} style={styles.itemImage} />
          ) : (
            <View style={styles.itemImagePlaceholder}>
              <Ionicons name="cube-outline" size={24} color="#D6D6D6" />
            </View>
          )}
        </View>

        <View style={styles.detailsBox}>
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="person-outline" size={16} color="#878787" style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Buyer Name</Text>
            </View>
            <Text style={styles.detailValue}>{order.buyerName}</Text>
          </View>
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="storefront-outline" size={16} color="#878787" style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Seller Name</Text>
            </View>
            <Text style={styles.detailValue}>{order.sellerName}</Text>
          </View>
          <View style={styles.detailRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="pricetag-outline" size={16} color="#878787" style={{ marginRight: 6 }} />
              <Text style={styles.detailLabel}>Offer Price</Text>
            </View>
            <Text style={styles.detailValue}>{formatPrice(order.offeredPrice)}</Text>
          </View>
        </View>

        <View style={styles.messageBox}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color="#878787" style={{ marginRight: 6 }} />
            <Text style={styles.detailLabel}>Message from Buyer</Text>
          </View>
          <Text style={styles.messageText}>{'"' + (order.message || 'No message.') + '"'}</Text>
        </View>
      </ScrollView>

      {isSeller && order.status === 'PENDING' && (
        <View style={[styles.actionBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TouchableOpacity
            onPress={() => handleStatusUpdate('REJECTED')}
            style={styles.declineBtn}>
            <Ionicons name="close-circle-outline" size={18} color="#1A3124" style={{ marginRight: 6 }} />
            <Text style={styles.declineText}>Decline</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleStatusUpdate('ACCEPTED')} style={styles.acceptBtn}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#E5EDC4" style={{ marginRight: 6 }} />
            <Text style={styles.acceptText}>Accept</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toolbar: {
    backgroundColor: '#1A3124',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  backBtn: { padding: 4, marginRight: 16 },
  toolbarTitle: { color: '#E5EDC4', fontSize: 16, fontWeight: '700' },
  statusSection: { backgroundColor: '#F5F8EC', padding: 20, marginBottom: 8 },
  orderId: { fontSize: 13, color: '#878787', marginBottom: 8 },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#388E3C',
    marginRight: 10,
  },
  statusLabel: { fontSize: 15, fontWeight: '700', color: '#1A3124' },
  itemCard: {
    backgroundColor: '#F5F8EC',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemTitle: { fontSize: 14, color: '#1A3124', marginBottom: 4 },
  itemPrice: { fontSize: 16, fontWeight: '700', color: '#1A3124' },
  itemImage: { width: 60, height: 60, borderRadius: 4, marginLeft: 16 },
  itemImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 4,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  detailsBox: { backgroundColor: '#F5F8EC', padding: 20, marginBottom: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  detailLabel: { color: '#878787', fontSize: 13 },
  detailValue: { color: '#1A3124', fontSize: 13, fontWeight: '500' },
  messageBox: { backgroundColor: '#F5F8EC', padding: 20 },
  messageText: {
    marginTop: 8,
    fontSize: 14,
    color: '#1A3124',
    fontStyle: 'italic',
    lineHeight: 20,
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#F5F8EC',
    flexDirection: 'row',
    padding: 12,
    elevation: 10,
  },
  declineBtn: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#D6D6D6',
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginRight: 12,
  },
  declineText: { color: '#1A3124', fontWeight: '700' },
  acceptBtn: {
    flex: 1,
    height: 48,
    backgroundColor: '#1A3124',
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  acceptText: { color: '#E5EDC4', fontWeight: '700' },
});
