import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { listingsApi } from '@/api/listings.api';
import { ListingCard } from '@/components/ListingCard';
import type { Listing } from '@/types';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export function CategoryListingsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { wasteCategory, categoryName } = route.params as {
    wasteCategory: string;
    categoryName: string;
  };

  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalResults, setTotalResults] = useState(0);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listingsApi.search({ wasteCategory, page: 0, size: 50 });
      if (res.success && res.data) {
        setListings(res.data.content);
        setTotalResults(res.data.totalElements);
      }
    } catch (e) {
      console.log('Fetch Listings Error:', e);
    } finally {
      setLoading(false);
    }
  }, [wasteCategory]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#E5EDC4" />
        </TouchableOpacity>
        <View style={styles.titleBox}>
          <Text style={styles.title}>{categoryName}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{totalResults} items</Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#4D8D40" />
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={fetchListings} tintColor="#4D8D40" />
          }
          renderItem={({ item }) => (
            <ListingCard
              listing={item}
              onPress={() => navigation.navigate('ListingDetail', { listingId: item.id })}
              fullWidth={false}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons name="leaf-outline" size={48} color="#E5EDC4" />
              </View>
              <Text style={styles.emptyTitle}>Nothing available</Text>
              <Text style={styles.emptySub}>{"We couldn't find any items in this category."}</Text>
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
    backgroundColor: '#1A3124',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  backBtn: { padding: 4, marginBottom: 16 },
  titleBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: '#E5EDC4', fontSize: 24, fontWeight: '800' },
  badge: {
    backgroundColor: '#1A3124',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  badgeText: { color: '#E5EDC4', fontSize: 11, fontWeight: '700' },
  listContent: { paddingVertical: 24, paddingHorizontal: 16 },
  columnWrapper: { justifyContent: 'space-between' },
  emptyContainer: { paddingVertical: 100, alignItems: 'center' },
  emptyIcon: {
    width: 96,
    height: 96,
    backgroundColor: '#F5F8EC',
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#1A3124', marginBottom: 8 },
  emptySub: { fontSize: 14, color: '#1A3124', textAlign: 'center' },
});
