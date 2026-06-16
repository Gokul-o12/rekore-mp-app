import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { categoriesApi } from '@/api/categories.api';
import type { CategoryTree } from '@/api/categories.api';
import { listingsApi } from '@/api/listings.api';
import { ListingCard } from '@/components/ListingCard';
import type { Listing } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth.store';
import { F } from '@/theme/typography';
import { ListingGridSkeleton } from '@/components/skeletons/ListingGridSkeleton';

export function SearchScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const user = useAuthStore((s) => s.user);

  const [query, setQuery] = useState('');
  const [wasteCategory, setWasteCategory] = useState<string | undefined>(
    route.params?.wasteCategory
  );
  const [wasteSubcategory, setWasteSubcategory] = useState<string | undefined>(
    route.params?.wasteSubcategory
  );
  const [wasteChildCategory, setWasteChildCategory] = useState<string | undefined>(
    route.params?.wasteChildCategory
  );

  const [categoriesTree, setCategoriesTree] = useState<CategoryTree[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const ORDER_MAP: Record<string, number> = {
      waste: 0,
      Products: 1,
      machines: 2,
      machinaries: 2,
      machinery: 2,
      services: 3,
      service: 3,
      woods: 4,
      wood: 4,
    };
    categoriesApi.getTree().then((res) => {
      if (res.success && res.data) {
        const sorted = res.data.slice().sort((a, b) => {
          const nameA = a.name;
          const nameB = b.name;
          const indexA =
            ORDER_MAP[nameA] !== undefined
              ? ORDER_MAP[nameA]
              : ORDER_MAP[nameA.toLowerCase()] !== undefined
                ? ORDER_MAP[nameA.toLowerCase()]
                : 99;
          const indexB =
            ORDER_MAP[nameB] !== undefined
              ? ORDER_MAP[nameB]
              : ORDER_MAP[nameB.toLowerCase()] !== undefined
                ? ORDER_MAP[nameB.toLowerCase()]
                : 99;
          return indexA - indexB;
        });
        setCategoriesTree(sorted);
      }
    });
  }, []);

  useEffect(() => {
    if (route.params?.wasteCategory !== undefined) {
      setWasteCategory(route.params.wasteCategory);
      setWasteSubcategory(route.params.wasteSubcategory);
      setWasteChildCategory(route.params.wasteChildCategory);
    }
  }, [
    route.params?.wasteCategory,
    route.params?.wasteSubcategory,
    route.params?.wasteChildCategory,
  ]);

  const doSearch = useCallback(
    async (keyword: string, wasteCat?: string, wasteSub?: string, wasteChild?: string) => {
      setLoading(true);
      try {
        const res = await listingsApi.search({
          keyword: keyword.trim() || undefined,
          wasteCategory: wasteCat,
          wasteSubcategory: wasteSub,
          wasteChildCategory: wasteChild,
          page: 0,
          size: 40,
        });
        if (res.success && res.data) {
          const content = res.data.content || [];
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
      } catch (e) {
        console.log('Search Error:', e);
      } finally {
        setLoading(false);
      }
    },
    [user?.userId]
  );

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSearch(query, wasteCategory, wasteSubcategory, wasteChildCategory);
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, wasteCategory, wasteSubcategory, wasteChildCategory, doSearch]);

  const displayCategories = categoriesTree;

  const getSubcategories = () => {
    if (!wasteCategory) return [];
    const parent = categoriesTree.find((c) => c.name === wasteCategory);
    if (parent && parent.children) {
      return parent.children.map((c) => ({ code: c.name, value: c.name }));
    }
    return [];
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Search Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#E5EDC4" />
        </TouchableOpacity>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#4D8D40" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search materials, scrap, waste..."
            style={styles.searchInput}
            placeholderTextColor="#4D8D40"
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color="#4D8D40" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Auto-suggest */}
      {query.length > 0 && listings.length > 0 && (
        <View style={styles.suggestionsBox}>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 220 }}>
            {Array.from(new Set(listings.map((l) => l.title)))
              .filter((t) => t.toLowerCase().includes(query.toLowerCase()))
              .slice(0, 5)
              .map((title, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.suggestionRow}
                  onPress={() => {
                    setQuery(title);
                    Keyboard.dismiss();
                  }}>
                  <Ionicons name="search-outline" size={15} color="#4D8D40" />
                  <Text style={styles.suggestionText}>{title}</Text>
                </TouchableOpacity>
              ))}
          </ScrollView>
        </View>
      )}

      {/* Category filter */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity
            onPress={() => {
              setWasteCategory(undefined);
              setWasteSubcategory(undefined);
            }}
            style={[styles.chip, !wasteCategory && styles.chipActive]}>
            <Text style={[styles.chipText, !wasteCategory && styles.chipTextActive]}>All</Text>
          </TouchableOpacity>
          {displayCategories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => {
                setWasteCategory((prev) => (prev === cat.name ? undefined : cat.name));
                setWasteSubcategory(undefined);
              }}
              style={[styles.chip, wasteCategory === cat.name && styles.chipActive]}>
              <Text style={[styles.chipText, wasteCategory === cat.name && styles.chipTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Sub-category filter */}
      {wasteCategory && (
        <View style={styles.subFilterBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterScroll}>
            <TouchableOpacity
              onPress={() => setWasteSubcategory(undefined)}
              style={[styles.subChip, !wasteSubcategory && styles.subChipActive]}>
              <Text style={[styles.subChipText, !wasteSubcategory && styles.subChipTextActive]}>
                All Types
              </Text>
            </TouchableOpacity>
            {getSubcategories().map((cat) => (
              <TouchableOpacity
                key={cat.code}
                onPress={() =>
                  setWasteSubcategory((prev) => (prev === cat.code ? undefined : cat.code))
                }
                style={[styles.subChip, wasteSubcategory === cat.code && styles.subChipActive]}>
                <Text
                  style={[
                    styles.subChipText,
                    wasteSubcategory === cat.code && styles.subChipTextActive,
                  ]}>
                  {cat.value}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Results */}
      {loading ? (
        <View style={styles.skeletonArea}>
          <ListingGridSkeleton count={6} />
        </View>
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.listArea}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <ListingCard
              listing={item}
              onPress={() => navigation.navigate('ListingDetail', { listingId: item.id })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={52} color="#4D8D40" />
              <Text style={styles.emptyTitle}>No results found</Text>
              <Text style={styles.emptySub}>Try different keywords or browse by category.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  skeletonArea: { flex: 1, paddingTop: 14 },
  loadingText: { fontFamily: F.medium, fontSize: 14, color: '#4D8D40' },

  // Header
  header: {
    backgroundColor: '#1A3124',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
    gap: 10,
  },
  backBtn: { padding: 4 },
  searchBar: {
    flex: 1,
    height: 42,
    backgroundColor: '#F5F8EC',
    borderRadius: 21,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#4D8D40',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: F.regular,
    fontSize: 14,
    color: '#1A3124',
  },

  // Suggestions
  suggestionsBox: {
    backgroundColor: '#F5F8EC',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDC4',
    gap: 10,
  },
  suggestionText: { fontFamily: F.regular, fontSize: 14, color: '#1A3124' },

  // Filters
  filterBar: {
    backgroundColor: '#F5F8EC',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  filterScroll: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F5F8EC',
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  chipActive: { backgroundColor: '#1A3124', borderColor: '#4D8D40' },
  chipText: { fontFamily: F.semiBold, fontSize: 13, color: '#1A3124' },
  chipTextActive: { color: '#E5EDC4' },

  subFilterBar: {
    backgroundColor: '#F5F8EC',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  subChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#F5F8EC',
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  subChipActive: { backgroundColor: '#1A3124', borderColor: '#4D8D40' },
  subChipText: { fontFamily: F.medium, fontSize: 12, color: '#1A3124' },
  subChipTextActive: { fontFamily: F.semiBold, color: '#E5EDC4' },

  // Grid
  listArea: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 100 },
  gridRow: { justifyContent: 'space-between' },

  // Empty state
  emptyBox: { paddingVertical: 100, alignItems: 'center', gap: 10 },
  emptyTitle: { fontFamily: F.bold, fontSize: 17, color: '#1A3124' },
  emptySub: {
    fontFamily: F.regular,
    fontSize: 13,
    color: '#4D8D40',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 32,
  },
});
