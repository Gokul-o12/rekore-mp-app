import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { RootNavigator } from '@/navigation';
import { useAuthStore } from '@/store/auth.store';
import { useWishlistStore } from '@/store/wishlist.store';
import { useAppConfigStore } from '@/store/app-config.store';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Roboto_400Regular,
  Roboto_500Medium,
  Roboto_700Bold,
} from '@expo-google-fonts/roboto';

export default function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const isLoading = useAuthStore((s) => s.isLoading);
  const loadWishlist = useWishlistStore((s) => s.loadWishlist);
  const fetchConfig = useAppConfigStore((s) => s.fetchConfig);

  const [fontsLoaded] = useFonts({
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
  });

  useEffect(() => {
    const init = async () => {
      await initAuth();
      await loadWishlist();
      try {
        await fetchConfig();
      } catch {}

      try {
        await Location.requestForegroundPermissionsAsync();
      } catch {}
      try {
        await ImagePicker.requestCameraPermissionsAsync();
      } catch {}
      try {
        await ImagePicker.requestMediaLibraryPermissionsAsync();
      } catch {}
    };
    init();
  }, []);

  if (!fontsLoaded || isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#fff',
        }}>
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
      <Toast />
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}
