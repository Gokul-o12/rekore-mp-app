import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { F } from '@/theme/typography';
import { useAuthStore } from '@/store/auth.store';
import { useWishlistStore } from '@/store/wishlist.store';

import { LoginScreen } from '@/screens/auth/LoginScreen';
import { RegisterScreen } from '@/screens/auth/RegisterScreen';
import { HomeScreen } from '@/screens/home/HomeScreen';
import { SearchScreen } from '@/screens/search/SearchScreen';
import { CreateListingScreen } from '@/screens/listing/CreateListingScreen';
import { ListingDetailScreen } from '@/screens/listing/ListingDetailScreen';
import { OrdersScreen } from '@/screens/orders/OrdersScreen';
import { ProfileScreen } from '@/screens/profile/ProfileScreen';
import { CategoryListingsScreen } from '@/screens/home/CategoryListingsScreen';
import { AllCategoriesScreen } from '@/screens/home/AllCategoriesScreen';
import { OrderDetailScreen } from '@/screens/orders/OrderDetailScreen';
import { MyListingsScreen } from '@/screens/listing/MyListingsScreen';
import { WishlistScreen } from '@/screens/profile/WishlistScreen';
import { MessagesScreen } from '@/screens/messages/MessagesScreen';
import { ChatDetailScreen } from '@/screens/messages/ChatDetailScreen';
import { PaymentScreen } from '@/screens/payment/PaymentScreen';
import { SubscriptionCheckoutScreen } from '@/screens/payment/SubscriptionCheckoutScreen';
import { AddressEditScreen } from '@/screens/profile/AddressEditScreen';
import { useChatStore } from '@/store/chat.store';
import { useNotificationStore } from '@/store/notification.store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const totalUnread = useNotificationStore((s) => s.unreadCount);
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#4D8D40',
        tabBarInactiveTintColor: '#000000',
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: [
          styles.tabBar,
          { height: 60 + insets.bottom, paddingBottom: insets.bottom + 5 },
        ],
        tabBarIcon: ({ focused, color }) => {
          let iconName: string = 'home';
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Explore') iconName = focused ? 'search' : 'search-outline';
          else if (route.name === 'Messages')
            iconName = focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline';
          else if (route.name === 'Account') iconName = focused ? 'person' : 'person-outline';

          if (route.name === 'Messages') {
            return (
              <View style={{ position: 'relative' }}>
                <Ionicons name={iconName as any} size={24} color={color} />
                {totalUnread > 0 && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>{totalUnread}</Text>
                  </View>
                )}
              </View>
            );
          }

          return <Ionicons name={iconName as any} size={24} color={color} />;
        },
      })}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen name="Explore" component={SearchScreen} options={{ tabBarLabel: 'Explore' }} />
      <Tab.Screen
        name="Sell"
        component={CreateListingScreen}
        options={{
          tabBarLabel: 'Sell',
          tabBarButton: (props) => (
            <TouchableOpacity
              style={{
                top: -16,
                justifyContent: 'center',
                alignItems: 'center',
                width: 76,
              }}
              onPress={props.onPress}
              activeOpacity={0.8}>
              <View
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 34,
                  backgroundColor: '#4D8D40',
                  justifyContent: 'center',
                  alignItems: 'center',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 3 },
                  shadowOpacity: 0.15,
                  shadowRadius: 4,
                  elevation: 4,
                }}>
                <Ionicons name="add" size={30} color="#FFFFFF" style={{ marginBottom: -3 }} />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontFamily: F.bold,
                    fontSize: 11,
                  }}>
                  Sell
                </Text>
              </View>
            </TouchableOpacity>
          ),
        }}
      />
      <Tab.Screen name="Messages" component={MessagesScreen} options={{ tabBarLabel: 'Message' }} />
      <Tab.Screen name="Account" component={ProfileScreen} options={{ tabBarLabel: 'Account' }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const user = useAuthStore((s) => s.user);

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      {user ? (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="ListingDetail" component={ListingDetailScreen} />
          <Stack.Screen name="CategoryListings" component={CategoryListingsScreen} />
          <Stack.Screen name="Categories" component={AllCategoriesScreen} />
          <Stack.Screen name="MyListings" component={MyListingsScreen} />
          <Stack.Screen name="Wishlist" component={WishlistScreen} />
          <Stack.Screen name="Orders" component={OrdersScreen} />
          <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
          <Stack.Screen name="ChatDetail" component={ChatDetailScreen} />
          <Stack.Screen name="Payment" component={PaymentScreen} />
          <Stack.Screen name="SubscriptionCheckout" component={SubscriptionCheckoutScreen} />
          <Stack.Screen name="AddressEdit" component={AddressEditScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  tabLabel: {
    fontFamily: F.bold,
    fontSize: 11,
    marginTop: 2,
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  tabBadgeText: {
    fontFamily: F.bold,
    color: '#FFFFFF',
    fontSize: 9,
  },
});
