import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Dimensions,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { listingsApi } from '@/api/listings.api';
import { ListingCard } from '@/components/ListingCard';
import type { Listing } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { ListingGridSkeleton } from '@/components/skeletons/ListingGridSkeleton';

const { width } = Dimensions.get('window');

export function MyListingsScreen() {
  const navigation = useNavigation<any>();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listingsApi.getMyListings({ page: 0, size: 50 });
      if (res.success && res.data) setListings(res.data.content);
    } catch (e) {
      console.log('Fetch My Listings Error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchListings();
    setRefreshing(false);
  }, [fetchListings]);

  const handleDelete = (listing: Listing) => {
    Alert.alert('Remove Post', `Confirm deletion of "${listing.title}"?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeletingId(listing.id);
          try {
            await listingsApi.delete(listing.id);
            setListings((prev) => prev.filter((l) => l.id !== listing.id));
            Toast.show({ type: 'success', text1: 'Item deleted' });
          } catch (e) {
            Toast.show({ type: 'error', text1: 'Action failed' });
          } finally {
            setDeletingId(null);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={24} color="#1A3124" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Inventory</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Sell')} style={styles.addBtn}>
            <Ionicons name="add" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={{ paddingHorizontal: 8, paddingTop: 16 }}>
          <ListingGridSkeleton count={6} />
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listArea}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4D8D40" />
          }
          renderItem={({ item }) => (
            <View style={{ width: (width - 48) / 2 }}>
              <View style={{ position: 'relative' }}>
                <ListingCard
                  listing={item}
                  onPress={() => navigation.navigate('ListingDetail', { listingId: item.id })}
                  fullWidth={true}
                />
                {!(
                  item.wasteCategory?.toLowerCase() === 'services' ||
                  item.wasteCategory?.toLowerCase() === 'service'
                ) && (
                  <View style={styles.actionOverlay}>
                    <TouchableOpacity
                      onPress={() => navigation.navigate('Sell', { listing: item })}
                      style={styles.actionBtn}>
                      <Ionicons name="create-outline" size={14} color="#4D8D40" />
                    </TouchableOpacity>
                    <View style={styles.divider} />
                    <TouchableOpacity
                      onPress={() => handleDelete(item)}
                      disabled={deletingId === item.id}
                      style={styles.actionBtn}>
                      {deletingId === item.id ? (
                        <ActivityIndicator size="small" color="#1A3124" />
                      ) : (
                        <Ionicons name="trash-outline" size={14} color="#1A3124" />
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="pricetags-outline" size={40} color="#E5EDC4" />
              </View>
              <Text style={styles.emptyTitle}>Inventory is empty</Text>
              <Text style={styles.emptySub}>Start trading your materials to see them here.</Text>
              <TouchableOpacity
                style={styles.mainAction}
                onPress={() => navigation.navigate('Sell')}>
                <Text style={styles.mainActionText}>Create Your First Post</Text>
              </TouchableOpacity>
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
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#1A3124' },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#4D8D40',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#4D8D40',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  listArea: { paddingHorizontal: 16, paddingTop: 24, paddingBottom: 100 },
  columnWrapper: { justifyContent: 'space-between' },
  actionOverlay: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(229, 237, 196, 0.95)',
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  actionBtn: {
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    width: 1,
    height: 16,
    backgroundColor: '#4D8D40',
  },
  emptyBox: { paddingVertical: 120, alignItems: 'center', paddingHorizontal: 32 },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#1A3124', marginBottom: 6 },
  emptySub: { fontSize: 14, color: '#1A3124', textAlign: 'center', marginBottom: 32 },
  mainAction: {
    backgroundColor: '#4D8D40',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 4,
  },
  mainActionText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
