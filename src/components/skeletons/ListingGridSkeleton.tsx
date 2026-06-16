import React from 'react';
import { Dimensions, StyleSheet, View } from 'react-native';
import { SkeletonBox } from './SkeletonBox';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

/** Mimics a single ListingCard in the 2-column grid */
function ListingCardSkeleton() {
  return (
    <View style={styles.card}>
      {/* Image */}
      <SkeletonBox height={130} borderRadius={12} style={styles.image} />
      {/* Tag */}
      <View style={styles.body}>
        <SkeletonBox width="50%" height={12} borderRadius={6} style={styles.mb6} />
        {/* Title */}
        <SkeletonBox width="90%" height={14} borderRadius={6} style={styles.mb4} />
        <SkeletonBox width="70%" height={14} borderRadius={6} style={styles.mb10} />
        {/* Price row */}
        <View style={styles.row}>
          <SkeletonBox width={60} height={18} borderRadius={6} />
          <SkeletonBox width={40} height={18} borderRadius={6} />
        </View>
      </View>
      {/* Dual-tone bottom bar */}
      <View style={styles.cardFooter}>
        <SkeletonBox width="60%" height={11} borderRadius={4} />
      </View>
    </View>
  );
}

interface Props {
  count?: number;
}

/** Grid of listing card skeletons */
export function ListingGridSkeleton({ count = 6 }: Props) {
  const items = Array.from({ length: count });
  return (
    <View style={styles.grid}>
      {items.map((_, i) => (
        <ListingCardSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 4,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#fff',
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  image: {
    margin: 0,
    borderRadius: 0,
  },
  body: {
    padding: 10,
  },
  cardFooter: {
    backgroundColor: '#F5F8EC',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  mb6: { marginBottom: 6 },
  mb4: { marginBottom: 4 },
  mb10: { marginBottom: 10 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
