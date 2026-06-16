import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  LayoutAnimation,
  Platform,
  UIManager,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { F } from '@/theme/typography';
import { categoriesApi, CategoryTree } from '@/api/categories.api';
import { getCategoryIcon } from '@/utils/category-icons';

function getCategoryPngIcon(name: string): any | null {
  const n = name.toLowerCase();
  if (n === 'all' || n === 'all streams') return require('../../../assets/category-all.png');
  if (n.includes('waste')) return require('../../../assets/category-waste.png');
  if (n.includes('product')) return require('../../../assets/category-products.png');
  if (
    n.includes('machinaries') ||
    n.includes('machinery') ||
    n.includes('machines') ||
    n.includes('machine')
  ) {
    return require('../../../assets/category-machines.png');
  }
  if (n.includes('service')) return require('../../../assets/category-services.png');
  if (n.includes('wood') || n.includes('timber') || n.includes('plywood')) {
    return require('../../../assets/category-woods.png');
  }
  if (
    n.includes('cardboard') ||
    n.includes('paper') ||
    n.includes('carton') ||
    n.includes('kraft')
  ) {
    return require('../../../assets/category-cardboard.png');
  }
  return null;
}

// Enable LayoutAnimation for Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export function AllCategoriesScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialTab = route.params?.initialTab ?? 'ALL';

  const [activeSidebar, setActiveSidebar] = useState<string>(initialTab);
  const [categoriesTree, setCategoriesTree] = useState<CategoryTree[]>([]);
  const [loading, setLoading] = useState(true);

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
      setLoading(false);
    });
  }, []);

  const handleSubPress = (parentCode: string, subCode: string) => {
    navigation.navigate('Explore', {
      wasteCategory: parentCode,
      wasteSubcategory: subCode,
    });
  };

  const handleViewAllMajor = (code: string) => {
    navigation.navigate('Explore', {
      wasteCategory: code,
      wasteSubcategory: undefined,
    });
  };

  const handleChildPress = (parentCode: string, subCode: string, childCode: string) => {
    navigation.navigate('Explore', {
      wasteCategory: parentCode,
      wasteSubcategory: subCode,
      wasteChildCategory: childCode,
    });
  };

  const switchTab = (tab: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveSidebar(tab);
  };

  const renderSectionHeader = (title: string) => {
    return (
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionHeaderTitle}>{title}</Text>
        <View style={styles.sectionHeaderLine} />
      </View>
    );
  };

  const renderGridItem = (
    key: string | number,
    icon: string,
    label: string,
    onPress: () => void,
    isActive = false
  ) => {
    const pngIcon = getCategoryPngIcon(label);
    return (
      <TouchableOpacity key={key} activeOpacity={0.7} onPress={onPress} style={styles.gridItem}>
        <View style={[styles.circleBox, isActive && styles.circleBoxActive]}>
          {pngIcon ? (
            <Image source={pngIcon} style={{ width: 32, height: 32 }} resizeMode="contain" />
          ) : (
            <Ionicons name={icon as any} size={22} color={isActive ? '#4CAF50' : '#1A3124'} />
          )}
        </View>
        <Text style={styles.itemLabel} numberOfLines={2}>
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const renderViewAllItem = (key: string | number, onPress: () => void) => {
    return (
      <TouchableOpacity key={key} activeOpacity={0.7} onPress={onPress} style={styles.gridItem}>
        <View style={[styles.circleBox, styles.viewAllCircle]}>
          <Ionicons name="chevron-forward" size={22} color="#4D8D40" />
        </View>
        <Text style={[styles.itemLabel, styles.viewAllLabel]}>View All</Text>
      </TouchableOpacity>
    );
  };

  const renderRootContent = (root: CategoryTree, includeDivider: boolean = false) => {
    const hasSubs = root.children && root.children.length > 0;
    return (
      <View key={root.id} style={styles.wasteGroupContainer}>
        {renderSectionHeader(root.name)}
        {hasSubs ? (
          root.children.map((sub) => {
            const hasChildren = sub.children && sub.children.length > 0;
            return (
              <View key={sub.id} style={styles.subCategoryBlock}>
                {/* Subcategory Header */}
                <TouchableOpacity
                  style={styles.subHeaderRow}
                  activeOpacity={0.7}
                  onPress={() => handleSubPress(root.name, sub.name)}>
                  <View style={styles.subHeaderIconCircle}>
                    {getCategoryPngIcon(sub.name) ? (
                      <Image
                        source={getCategoryPngIcon(sub.name)}
                        style={{ width: 18, height: 18 }}
                        resizeMode="contain"
                      />
                    ) : (
                      <Ionicons name={getCategoryIcon(sub.name) as any} size={16} color="#1A3124" />
                    )}
                  </View>
                  <Text style={styles.subHeaderTitle}>{sub.name}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={14}
                    color="#4D8D40"
                    style={{ marginLeft: 'auto' }}
                  />
                </TouchableOpacity>

                {/* Grid of Child Categories */}
                <View style={styles.grid}>
                  {hasChildren ? (
                    <>
                      {sub.children.map((child) =>
                        renderGridItem(child.id, getCategoryIcon(child.name), child.name, () =>
                          handleChildPress(root.name, sub.name, child.name)
                        )
                      )}
                      {renderViewAllItem(`${sub.id}-all`, () =>
                        handleSubPress(root.name, sub.name)
                      )}
                    </>
                  ) : (
                    renderViewAllItem(`${sub.id}-sole`, () => handleSubPress(root.name, sub.name))
                  )}
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.grid}>
            {renderGridItem(root.id, getCategoryIcon(root.name), root.name, () =>
              handleViewAllMajor(root.name)
            )}
          </View>
        )}
        {includeDivider && <View style={styles.sectionDivider} />}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor="#1A3124" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#E5EDC4" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Categories</Text>
      </View>

      {/* Main Split Body */}
      <View style={styles.body}>
        {/* Left Sidebar */}
        <View style={styles.sidebarContainer}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sidebarScroll}>
            {/* ALL Tab */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => switchTab('ALL')}
              style={[styles.sidebarItem, activeSidebar === 'ALL' && styles.sidebarItemActive]}>
              {activeSidebar === 'ALL' && <View style={styles.sidebarIndicator} />}
              <View
                style={[
                  styles.sidebarIconCircle,
                  activeSidebar === 'ALL' && styles.sidebarIconCircleActive,
                ]}>
                <Image
                  source={getCategoryPngIcon('all')}
                  style={{ width: 28, height: 28 }}
                  resizeMode="contain"
                />
              </View>
              <Text
                style={[styles.sidebarLabel, activeSidebar === 'ALL' && styles.sidebarLabelActive]}>
                All
              </Text>
            </TouchableOpacity>

            {/* Dynamic Roots Tab */}
            {categoriesTree.map((root) => {
              const isActive = activeSidebar.toLowerCase() === root.name.toLowerCase();
              const pngIcon = getCategoryPngIcon(root.name);

              return (
                <TouchableOpacity
                  key={root.id}
                  activeOpacity={0.7}
                  onPress={() => switchTab(root.name)}
                  style={[styles.sidebarItem, isActive && styles.sidebarItemActive]}>
                  {isActive && <View style={styles.sidebarIndicator} />}
                  <View
                    style={[styles.sidebarIconCircle, isActive && styles.sidebarIconCircleActive]}>
                    {pngIcon ? (
                      <Image
                        source={pngIcon}
                        style={{ width: 28, height: 28 }}
                        resizeMode="contain"
                      />
                    ) : (
                      <Ionicons
                        name={getCategoryIcon(root.name) as any}
                        size={22}
                        color={isActive ? '#4CAF50' : '#1A3124'}
                      />
                    )}
                  </View>
                  <Text style={[styles.sidebarLabel, isActive && styles.sidebarLabelActive]}>
                    {root.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Right Content */}
        <View style={styles.rightContentContainer}>
          {loading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#4D8D40" />
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.rightScrollContent}>
              {activeSidebar.toUpperCase() === 'ALL'
                ? categoriesTree.map((root, idx) =>
                    renderRootContent(root, idx < categoriesTree.length - 1)
                  )
                : categoriesTree
                    .filter((r) => r.name.toLowerCase() === activeSidebar.toLowerCase())
                    .map((root) => renderRootContent(root, false))}
            </ScrollView>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 56,
    backgroundColor: '#1A3124',
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: F.bold,
    color: '#E5EDC4',
    marginLeft: 16,
  },

  // Split Body
  body: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
  },

  // Left Sidebar
  sidebarContainer: {
    width: 105,
    backgroundColor: '#ffffff',
    borderRightWidth: 1,
    borderRightColor: '#4D8D40',
  },
  sidebarScroll: {
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  sidebarItem: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 12,
    position: 'relative',
  },
  sidebarItemActive: {
    backgroundColor: '#ffffff',
  },
  sidebarIndicator: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 4,
    backgroundColor: '#4CAF50',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  sidebarIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sidebarIconCircleActive: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  sidebarLabel: {
    fontSize: 10,
    fontFamily: F.medium,
    color: '#1A3124',
    marginTop: 4,
    textAlign: 'center',
  },
  sidebarLabelActive: {
    fontFamily: F.bold,
    color: '#4CAF50',
  },

  // Right Content Area
  rightContentContainer: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  rightScrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  rightSectionContainer: {
    alignSelf: 'stretch',
  },

  // Section Header with Row and Line
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontFamily: F.bold,
    color: '#1A3124',
    marginRight: 8,
  },
  sectionHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#4D8D40',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#F5F8EC',
    marginVertical: 16,
  },
  wasteGroupContainer: {
    alignSelf: 'stretch',
  },
  subCategoryBlock: {
    alignSelf: 'stretch',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  subHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#4D8D40',
  },
  subHeaderIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1.5,
    borderColor: '#4CAF50',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  subHeaderTitle: {
    fontSize: 12,
    fontFamily: F.bold,
    color: '#1A3124',
  },

  // 3-Column Grid Layout
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  gridItem: {
    width: '33.3%',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  circleBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  circleBoxActive: {
    backgroundColor: '#ffffff',
    borderColor: '#4CAF50',
    borderWidth: 2,
  },
  viewAllCircle: {
    backgroundColor: '#F5F8EC',
    borderColor: '#4CAF50',
  },
  itemLabel: {
    fontSize: 10,
    fontFamily: F.medium,
    color: '#1A3124',
    textAlign: 'center',
    lineHeight: 13,
  },
  viewAllLabel: {
    fontFamily: F.bold,
    color: '#4D8D40',
  },
});
