/**
 * Roboto font family constants.
 * Use these instead of fontWeight so the Roboto typeface renders consistently
 * on both iOS and Android.
 */
export const F = {
  regular: 'Roboto_400Regular',
  medium: 'Roboto_500Medium',
  semiBold: 'Roboto_500Medium', // Roboto has no 600; use Medium for semibold
  bold: 'Roboto_700Bold',
  extraBold: 'Roboto_700Bold', // Roboto has no 800; use Bold
  black: 'Roboto_700Bold', // Roboto has no 900; use Bold
} as const;
