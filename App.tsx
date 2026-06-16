import React, { useEffect, useState } from 'react';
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
import * as SplashScreenExpo from 'expo-splash-screen';
import { CustomSplashScreen } from '@/components/CustomSplashScreen';
import {
  useFonts,
  Roboto_400Regular,
  Roboto_500Medium,
  Roboto_700Bold,
} from '@expo-google-fonts/roboto';

// Keep the native splash visible until our custom one takes over
SplashScreenExpo.preventAutoHideAsync().catch(() => {});

const MIN_SPLASH_MS = 1800; // 1.8 seconds splash screen

export default function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const isLoadingAuth = useAuthStore((s) => s.isLoading);
  const loadWishlist = useWishlistStore((s) => s.loadWishlist);
  const fetchConfig = useAppConfigStore((s) => s.fetchConfig);

  const [fontsLoaded] = useFonts({
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_700Bold,
  });

  const [isSplashTimerDone, setIsSplashTimerDone] = useState(false);
  const [showCustomSplash, setShowCustomSplash] = useState(true);

  useEffect(() => {
    // Hide the native splash immediately so our custom UI takes over seamlessly
    SplashScreenExpo.hideAsync().catch(() => {});

    const init = async () => {
      const startedAt = Date.now();
      try {
        await initAuth();
        await loadWishlist();
        try {
          await fetchConfig();
        } catch {}

        Location.requestForegroundPermissionsAsync().catch(() => {});
        ImagePicker.requestCameraPermissionsAsync().catch(() => {});
        ImagePicker.requestMediaLibraryPermissionsAsync().catch(() => {});
      } finally {
        const elapsed = Date.now() - startedAt;
        const remaining = MIN_SPLASH_MS - elapsed;
        if (remaining > 0) {
          await new Promise((resolve) => setTimeout(resolve, remaining));
        }
        setIsSplashTimerDone(true);
      }
    };
    init();
  }, []);

  // When timer is done, fonts are loaded, and auth isn't loading, hide splash
  useEffect(() => {
    if (isSplashTimerDone && fontsLoaded && !isLoadingAuth) {
      setShowCustomSplash(false);
    }
  }, [isSplashTimerDone, fontsLoaded, isLoadingAuth]);

  if (showCustomSplash || !fontsLoaded) {
    return <CustomSplashScreen />;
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
