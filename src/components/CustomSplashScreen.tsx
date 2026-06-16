import React from 'react';
import { StyleSheet, Text, View, Dimensions, Image } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { F } from '@/theme/typography';

const { width, height } = Dimensions.get('window');

const rekoreLogo = require('../../assets/images/Rekore - White.png');
const partnerLogo = require('../../assets/images/twmf-logo.jpeg');

export function CustomSplashScreen() {
  const waveHeight = height * 0.68;
  return (
    <View style={styles.container}>
      {/* Absolute Vector Wave Background */}
      <View style={StyleSheet.absoluteFill}>
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
          <Path
            d={`M0 0 
               H${width} 
               V${waveHeight} 
               C${width * 0.65} ${waveHeight - 110}, ${width * 0.35} ${waveHeight + 70}, 0 ${waveHeight - 50} 
               Z`}
            fill="#4d8d40"
          />
        </Svg>
      </View>

      <SafeAreaView style={styles.safeArea}>
        {/* Rekore — centered perfectly in the green zone */}
        <View style={styles.mainLogoWrap}>
          <Image source={rekoreLogo} style={styles.rekoreLogo} resizeMode="contain" />
        </View>

        {/* TWMF — partner section pinned safely at the bottom */}
        <View style={styles.partnerSection}>
          <Text style={styles.partnerLabel}>In partnership with</Text>
          <Image source={partnerLogo} style={styles.partnerLogo} resizeMode="contain" />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingBottom: 48,
  },
  mainLogoWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    // Optically offsets the logo upward to center it beautifully inside the green portion
    paddingBottom: height * 0.1,
  },
  rekoreLogo: {
    width: 260,
    height: 100,
    marginTop: 'auto',
    marginBottom: 'auto',
  },
  partnerSection: {
    alignItems: 'center',
    width: '100%',
  },
  partnerLabel: {
    fontFamily: F.medium,
    fontSize: 15,
    color: '#4d8d40',
    marginBottom: 16,
  },
  partnerLogo: {
    width: 240,
    height: 75,
  },
});
