import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export default function MapView(props: any) {
  return (
    <View style={[props.style, styles.container]}>
      <Text style={styles.text}>Map is not supported on web</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#4D8D40',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#4D8D40',
  },
  text: {
    color: '#1A3124',
    fontSize: 14,
    fontWeight: '500',
  },
});
