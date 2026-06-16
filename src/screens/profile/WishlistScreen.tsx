import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  StatusBar,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useWishlistStore } from '@/store/wishlist.store';
import type { Listing } from '@/types';
import { formatImageUrl } from '../../utils/image';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

function formatPrice(price: number): string {
  try {
    return '₹' + price.toFixed(0).replace(/(\d)(?=(\d{2})+\d$)/g, '$1,');
  } catch {
    return '₹' + price;
  }
}

function WishlistCard({ item, onRemove }: { item: Listing; onRemove: () => void }) {
  const navigation = useNavigation<any>();
  const imageUri = formatImageUrl(item.imageUrls?.[0]);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('ListingDetail', { listingId: item.id })}
      activeOpacity={0.85}>
      {/* Image */}
      <View style={styles.imageBox}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={36} color="#4D8D40" />
          </View>
        )}
        {/* Remove wishlist button */}
        <TouchableOpacity style={styles.heartBtn} onPress={onRemove}>
          <Ionicons name="heart" size={20} color="#E5EDC4" />
        </TouchableOpacity>
      </View>

      {/* Info */}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardPrice}>{formatPrice(item.price)}</Text>
        <View style={styles.cardMeta}>
          <Ionicons name="location-outline" size={11} color="#4D8D40" />
          <Text style={styles.cardLocation} numberOfLines={1}>
            {item.location}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function WishlistScreen() {
  const navigation = useNavigation<any>();
  const { wishlist, removeFromWishlist, loadWishlist } = useWishlistStore();

  // Reload wishlist on mount to ensure it's fresh
  useEffect(() => {
    loadWishlist();
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#1A3124" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Wishlist</Text>
        <View style={[styles.countBadge, { flexDirection: 'row' }]}>
          <Ionicons name="heart" size={12} color="#fff" style={{ marginRight: 4 }} />
          <Text style={styles.countText}>{wishlist.length}</Text>
        </View>
      </View>

      {wishlist.length === 0 ? (
        /* Empty State */
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="heart-outline" size={52} color="#4D8D40" />
          </View>
          <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
          <Text style={styles.emptySubtitle}>
            Tap the heart icon on any listing to save it here
          </Text>
          <TouchableOpacity style={[styles.browseBtn, { flexDirection: 'row', alignItems: 'center' }]} onPress={() => navigation.navigate('Explore')}>
            <Text style={styles.browseBtnText}>Browse Materials</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={wishlist}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <WishlistCard item={item} onRemove={() => removeFromWishlist(item.id)} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4D8D40',
    marginRight: 12,
  },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '800', color: '#1A3124' },
  countBadge: {
    backgroundColor: '#4D8D40',
    borderRadius: 12,
    minWidth: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  countText: { color: '#fff', fontSize: 13, fontWeight: '800' },

  listContent: { padding: 16, paddingBottom: 90 },
  row: { justifyContent: 'space-between' },

  card: {
    width: CARD_WIDTH,
    backgroundColor: '#F5F8EC',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  imageBox: { width: '100%', height: 140, position: 'relative' },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1,
    backgroundColor: '#4D8D40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(192, 212, 76,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  cardBody: { padding: 12 },
  cardTitle: { fontSize: 13, fontWeight: '700', color: '#1A3124', marginBottom: 6, lineHeight: 18 },
  cardPrice: { fontSize: 16, fontWeight: '900', color: '#4D8D40', marginBottom: 6 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  cardLocation: { fontSize: 11, color: '#4D8D40', fontWeight: '500', flex: 1 },

  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F5F8EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#E5EDC4',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A3124',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#1A3124',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  browseBtn: {
    backgroundColor: '#4D8D40',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 2,
  },
  browseBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
