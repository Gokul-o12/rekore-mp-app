import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SkeletonBox } from './SkeletonBox';

/** Mimics a single order/message conversation row */
function OrderRowSkeleton() {
  return (
    <View style={styles.row}>
      {/* Avatar circle */}
      <SkeletonBox width={46} height={46} borderRadius={23} />
      {/* Body */}
      <View style={styles.body}>
        <View style={styles.topLine}>
          <SkeletonBox width="45%" height={14} borderRadius={6} />
          <SkeletonBox width={50} height={11} borderRadius={6} />
        </View>
        <SkeletonBox width="70%" height={12} borderRadius={6} style={styles.mb4} />
        <View style={styles.bottomLine}>
          <SkeletonBox width="55%" height={12} borderRadius={6} />
          <SkeletonBox width={55} height={18} borderRadius={6} />
        </View>
      </View>
    </View>
  );
}

interface Props {
  count?: number;
}

export function OrderListSkeleton({ count = 5 }: Props) {
  const items = Array.from({ length: count });
  return (
    <View style={styles.container}>
      {items.map((_, i) => (
        <OrderRowSkeleton key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5EDC4',
    gap: 12,
  },
  body: {
    flex: 1,
    gap: 6,
  },
  topLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mb4: { marginBottom: 0 },
});
