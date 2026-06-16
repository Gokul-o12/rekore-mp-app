import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SkeletonBox } from './SkeletonBox';

/**
 * Skeleton for ProfileScreen header + quick-links + menu rows.
 * Matches the dark #1A3124 header layout exactly.
 */
export function ProfileSkeleton() {
  return (
    <View style={styles.container}>
      {/* Dark header block */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <SkeletonBox width={140} height={22} borderRadius={8} style={styles.dimBox} />
          <SkeletonBox width={24} height={24} borderRadius={12} style={styles.dimBox} />
        </View>
        <View style={styles.userCard}>
          <SkeletonBox width={56} height={56} borderRadius={28} style={styles.dimBox} />
          <View style={styles.userInfo}>
            <SkeletonBox width={140} height={18} borderRadius={8} style={styles.dimBox} />
            <SkeletonBox width={180} height={13} borderRadius={6} style={[styles.dimBox, { marginTop: 8 }]} />
          </View>
        </View>
      </View>

      {/* Quick links bar */}
      <View style={styles.quickLinks}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.qLink}>
            <SkeletonBox width={50} height={50} borderRadius={25} style={styles.mb8} />
            <SkeletonBox width={48} height={12} borderRadius={6} />
          </View>
        ))}
      </View>

      {/* Menu rows */}
      <View style={styles.menuSection}>
        <SkeletonBox width={130} height={13} borderRadius={6} style={styles.sectionTitle} />
        <View style={styles.menuBox}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.menuRow}>
              <SkeletonBox width={22} height={22} borderRadius={6} style={styles.mr16} />
              <SkeletonBox width="55%" height={14} borderRadius={6} />
            </View>
          ))}
        </View>
      </View>

      <View style={styles.menuSection}>
        <SkeletonBox width={90} height={13} borderRadius={6} style={styles.sectionTitle} />
        <View style={styles.menuBox}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.menuRow}>
              <SkeletonBox width={22} height={22} borderRadius={6} style={styles.mr16} />
              <SkeletonBox width="45%" height={14} borderRadius={6} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

  header: {
    backgroundColor: '#1A3124',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  userInfo: { flex: 1 },

  // Dim boxes look natural on the dark header
  dimBox: { backgroundColor: 'rgba(255,255,255,0.15)' },

  quickLinks: {
    flexDirection: 'row',
    backgroundColor: '#E5EDC4',
    paddingVertical: 20,
    marginBottom: 10,
    justifyContent: 'space-around',
  },
  qLink: { alignItems: 'center' },
  mb8: { marginBottom: 8 },

  menuSection: { marginTop: 10, paddingHorizontal: 16 },
  sectionTitle: { marginBottom: 10, marginLeft: 4 },
  menuBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5EDC4',
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F8EC',
  },
  mr16: { marginRight: 16 },
});
