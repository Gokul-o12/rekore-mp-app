import React from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { SkeletonBox } from './SkeletonBox';

const { width } = Dimensions.get('window');

// Matches the exact same CARD_WIDTH calculation from HomeScreen
const EVENT_CARD_WIDTH = width * (410 / 440);
const EVENT_CARD_GAP = width * (12 / 440);

/** Mimics a single TWMF event card exactly — image + #e5edc4 info panel */
function EventCardSkeleton() {
  return (
    <View style={[styles.card, { width: EVENT_CARD_WIDTH, marginRight: EVENT_CARD_GAP }]}>
      {/* Image placeholder — same height as eventImage */}
      <SkeletonBox height={160} borderRadius={0} style={{ borderRadius: 0 }} />

      {/* Info area — exact match of eventInfo with #e5edc4 background */}
      <View style={styles.info}>
        {/* Badge row: "TWMF EVENT" pill + date */}
        <View style={styles.topRow}>
          <SkeletonBox width={88} height={22} borderRadius={6} style={styles.dimOnSage} />
          <SkeletonBox width={65} height={14} borderRadius={6} style={styles.dimOnSage} />
        </View>
        {/* Title lines */}
        <SkeletonBox width="85%" height={15} borderRadius={6} style={[styles.dimOnSage, styles.mb4]} />
        <SkeletonBox width="65%" height={15} borderRadius={6} style={[styles.dimOnSage, styles.mb10]} />
        {/* Description lines */}
        <SkeletonBox width="95%" height={13} borderRadius={6} style={[styles.dimOnSage, styles.mb4]} />
        <SkeletonBox width="75%" height={13} borderRadius={6} style={[styles.dimOnSage, styles.mb12]} />
        {/* "View Details →" row */}
        <SkeletonBox width={100} height={13} borderRadius={6} style={styles.dimOnSage} />
      </View>
    </View>
  );
}

interface Props {
  count?: number;
}

/**
 * Renders a horizontal ScrollView of event card skeletons.
 * Uses ScrollView so the cards align exactly like the real carousel.
 */
export function EventsCarouselSkeleton({ count = 2 }: Props) {
  const items = Array.from({ length: count });
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      scrollEnabled={false}
      contentContainerStyle={styles.scrollContent}
      style={styles.scroll}>
      {items.map((_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: width * (10 / 440),
    paddingBottom: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  info: {
    padding: 16,
    backgroundColor: '#e5edc4',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  // Skeleton boxes on #e5edc4 background need to be a slightly darker sage tone
  dimOnSage: {
    backgroundColor: '#c8d8a8',
  },
  mb4: { marginBottom: 4 },
  mb10: { marginBottom: 10 },
  mb12: { marginBottom: 12 },
});
