import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import type { Order } from '@/types';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  order: Order;
  onPress: () => void;
  viewAs: 'buyer' | 'seller';
}

function statusStyle(status: string): { color: string; label: string } {
  switch (status) {
    case 'PENDING':
      return { color: '#1A3124', label: 'In Review' };
    case 'ACCEPTED':
      return { color: '#4D8D40', label: 'Confirmed' };
    case 'REJECTED':
      return { color: '#1A3124', label: 'Cancelled' };
    case 'COMPLETED':
      return { color: '#6366F1', label: 'Finished' };
    default:
      return { color: '#4D8D40', label: status };
  }
}

function formatPrice(price?: number): string {
  if (price === undefined) return '';
  try {
    return '₹' + price.toFixed(0).replace(/(\d)(?=(\d{2})+\d$)/g, '$1,');
  } catch (e) {
    return '₹' + price;
  }
}

export function OrderCard({ order, onPress, viewAs }: Props) {
  const { color, label } = statusStyle(order.status);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9} style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.statusPoint, { backgroundColor: color }]} />
        <Text style={[styles.statusText, { color }]}>{label}</Text>
        <View style={styles.orderIdRow}>
          <Ionicons name="barcode-outline" size={12} color="#4D8D40" />
          <Text style={styles.orderId}>TRX-{order.id}</Text>
        </View>
      </View>

      <Text style={styles.listingTitle} numberOfLines={1}>
        {order.listingTitle || 'Scrap Material'}
      </Text>

      <View style={styles.footer}>
        <View>
          <Text style={styles.priceLabel}>Agreed Amount</Text>
          <Text style={styles.priceValue}>
            {formatPrice(order.offeredPrice || order.listingPrice)}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={{ flex: 1, paddingLeft: 16 }}>
          <Text style={styles.priceLabel}>
            {viewAs === 'buyer' ? 'Sourcing from' : 'Buying by'}
          </Text>
          <View style={styles.participantRow}>
            <Ionicons name="person-circle-outline" size={14} color="#1A3124" />
            <Text style={styles.participantName} numberOfLines={1}>
              {viewAs === 'buyer' ? order.sellerName : order.buyerName}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F5F8EC',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#4D8D40',
    elevation: 2,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  statusPoint: { width: 6, height: 6, borderRadius: 3, marginRight: 8 },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    flex: 1,
  },
  orderIdRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  orderId: { fontSize: 11, color: '#4D8D40', fontWeight: '600' },
  listingTitle: { fontSize: 18, fontWeight: '700', color: '#1A3124', marginBottom: 20 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5EDC4',
  },
  divider: { width: 1, height: 30, backgroundColor: '#4D8D40', marginLeft: 16 },
  priceLabel: {
    fontSize: 10,
    color: '#4D8D40',
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  priceValue: { fontSize: 15, fontWeight: '800', color: '#1A3124' },
  participantRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  participantName: { fontSize: 13, fontWeight: '600', color: '#1A3124' },
});
