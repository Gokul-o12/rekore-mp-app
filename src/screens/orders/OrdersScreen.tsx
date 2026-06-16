import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ordersApi } from '@/api/orders.api';
import { OrderCard } from '@/components/OrderCard';
import type { Order } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { OrderListSkeleton } from '@/components/skeletons/OrderListSkeleton';

type Tab = 'orders' | 'sales';

export function OrdersScreen() {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [sales, setSales] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, sRes] = await Promise.all([
        ordersApi.getSent({ page: 0, size: 50 }),
        ordersApi.getReceived({ page: 0, size: 50 }),
      ]);
      if (oRes.success && oRes.data) setOrders(oRes.data.content);
      if (sRes.success && sRes.data) setSales(sRes.data.content);
    } catch (e) {
      console.log('Fetch Orders Error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  }, [fetchAll]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const data = activeTab === 'orders' ? orders : sales;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Flipkart style toolbar */}
      <View style={styles.toolbar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1A3124" />
        </TouchableOpacity>
        <Text style={styles.toolbarTitle}>Orders & Transactions</Text>
      </View>

      {/* Modern High-Density Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          onPress={() => setActiveTab('orders')}
          style={[styles.tab, activeTab === 'orders' && styles.tabActive]}>
          <Text style={[styles.tabText, activeTab === 'orders' && styles.tabTextActive]}>
            PURCHASES
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setActiveTab('sales')}
          style={[styles.tab, activeTab === 'sales' && styles.tabActive]}>
          <Text style={[styles.tabText, activeTab === 'sales' && styles.tabTextActive]}>SALES</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <OrderListSkeleton count={5} />
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listArea}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4D8D40" />
          }
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              viewAs={activeTab === 'orders' ? 'buyer' : 'seller'}
              onPress={() =>
                navigation.navigate('OrderDetail', {
                  orderId: item.id,
                  viewAs: activeTab === 'orders' ? 'buyer' : 'seller',
                })
              }
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="receipt-outline" size={60} color="#4D8D40" />
              <Text style={styles.emptyTitle}>No transaction history</Text>
              <Text style={styles.emptySub}>Your trade orders will appear here.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toolbar: {
    height: 56,
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  backBtn: { padding: 4 },
  toolbarTitle: { fontSize: 17, fontWeight: '700', color: '#1A3124', marginLeft: 12 },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  tab: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: '#4D8D40' },
  tabText: { fontSize: 13, fontWeight: '700', color: '#4D8D40' },
  tabTextActive: { color: '#4D8D40' },
  listArea: { padding: 8, paddingBottom: 90 },
  emptyBox: { paddingVertical: 120, alignItems: 'center', paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#1A3124', marginTop: 16 },
  emptySub: { fontSize: 14, color: '#4D8D40', textAlign: 'center', marginTop: 8 },
});
