import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, Dimensions, StyleSheet, Share } from 'react-native';
import type { Listing } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import { useWishlistStore } from '@/store/wishlist.store';
import { useAppConfigStore } from '@/store/app-config.store';
import { F } from '@/theme/typography';

import { formatImageUrl } from '@/utils/image';

interface Props {
  listing: Listing;
  onPress: () => void;
  fullWidth?: boolean;
}

const { width } = Dimensions.get('window');

function formatMaterialName(name: string): string {
  if (!name) return '';
  return name
    .replace(/_/g, ' ')
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function formatPrice(price: number): string {
  try {
    return '₹' + price.toFixed(0).replace(/(\d)(?=(\d{2})+\d$)/g, '$1,');
  } catch {
    return '₹' + price;
  }
}

export function ListingCard({ listing, onPress, fullWidth = false }: Props) {
  const [imgError, setImgError] = useState(false);
  const hasImage =
    !imgError && listing.imageUrls && listing.imageUrls.length > 0 && !!listing.imageUrls[0];

  const itemWidth = fullWidth ? '100%' : (width - 48) / 2;
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlistStore();
  const isWished = isInWishlist(listing.id);
  const config = useAppConfigStore((s) => s.config);
  const isElite = !!(config?.eliteSubscriptionEnabled && listing.sellerEliteVerified);

  const handleShare = async () => {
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

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.card, { width: itemWidth }]}>
      <View style={styles.imageBox}>
        {hasImage ? (
          <Image
            source={{ uri: formatImageUrl(listing.imageUrls[0]) }}
            style={styles.image}
            resizeMode="cover"
            resizeMethod="resize"
            onError={() => setImgError(true)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={32} color="#4D8D40" />
            <Text style={styles.placeholderText}>No Image</Text>
          </View>
        )}

        {/* Negotiable Badge */}
        {listing.negotiable && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>NEGOTIABLE</Text>
          </View>
        )}
        {/* Elite Badge on image */}
        {isElite && (
          <View style={styles.eliteImageBadge}>
            <Ionicons name="star" size={8} color="#fff" />
            <Text style={styles.eliteImageBadgeText}>ELITE</Text>
          </View>
        )}
        <View style={styles.actionBtns}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={handleShare}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <Ionicons name="share-social-outline" size={13} color="#1A3124" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => (isWished ? removeFromWishlist(listing.id) : addToWishlist(listing))}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <Ionicons
              name={isWished ? 'heart' : 'heart-outline'}
              size={14}
              color={isWished ? '#E5EDC4' : '#1A3124'}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.metaRow}>
          <View style={styles.catRow}>
            <Ionicons name="pricetag-outline" size={10} color="#4D8D40" />
            <Text style={styles.catText} numberOfLines={1}>
              {formatMaterialName(listing.wasteCategory)}
            </Text>
          </View>
          <View style={styles.weightRow}>
            <Ionicons name="scale-outline" size={12} color="#1A3124" />
            <Text style={styles.weightText}>
              {listing.weight} {listing.weightUnit}
            </Text>
          </View>
        </View>
        <View style={styles.sellerRow}>
          <Ionicons name="person-circle-outline" size={12} color="#4D8D40" />
          <Text style={styles.sellerText} numberOfLines={1}>
            {listing.sellerName || 'Verified Partner'}
          </Text>
          {isElite && (
            <View style={styles.eliteSellerBadge}>
              <Ionicons name="star" size={8} color="#1A3124" />
              <Text style={styles.eliteSellerBadgeText}>Elite</Text>
            </View>
          )}
        </View>
        <Text style={styles.title} numberOfLines={1}>
          {listing.title}
        </Text>
        {listing.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {listing.description}
          </Text>
        ) : null}
        <View style={styles.footer}>
          <Text style={styles.price}>{formatPrice(listing.price)}</Text>
          <View style={styles.locBox}>
            <Ionicons name="location" size={8} color="#4D8D40" />
            <Text style={styles.locText} numberOfLines={1}>
              {listing.location.split(',')[0]}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#4D8D40',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  imageBox: { width: '100%', height: 148, backgroundColor: '#F5F8EC', position: 'relative' },
  image: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  placeholderText: { fontFamily: F.semiBold, fontSize: 11, color: '#4D8D40' },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
  },
  badgeText: { fontFamily: F.extraBold, color: '#fff', fontSize: 9, letterSpacing: 0.5 },
  actionBtns: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  content: { padding: 10 },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 4,
  },
  sellerText: {
    fontFamily: F.bold,
    fontSize: 9,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
    paddingRight: 8,
  },
  catText: {
    fontFamily: F.bold,
    fontSize: 10,
    color: '#4D8D40',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    flex: 1,
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weightText: { fontFamily: F.semiBold, fontSize: 10, color: '#1A3124' },
  title: {
    fontFamily: F.semiBold,
    fontSize: 13,
    color: '#1A3124',
    marginBottom: 8,
    lineHeight: 18,
  },
  description: {
    fontFamily: F.medium,
    fontSize: 13,
    color: '#1A3124',
    marginBottom: 8,
    lineHeight: 16,
  },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontFamily: F.extraBold, fontSize: 15, color: '#1A3124' },
  locBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    gap: 3,
  },
  locText: { fontFamily: F.medium, fontSize: 9, color: '#1A3124', maxWidth: 56 },
  eliteImageBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: '#1A3124',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  eliteImageBadgeText: {
    fontFamily: F.extraBold,
    color: '#fff',
    fontSize: 8,
    letterSpacing: 0.8,
  },
  eliteSellerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A3124',
    borderColor: '#FCD34D',
    borderWidth: 1,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
    gap: 2,
  },
  eliteSellerBadgeText: {
    fontFamily: F.extraBold,
    fontSize: 8,
    color: '#B45309',
    letterSpacing: 0.4,
  },
});
