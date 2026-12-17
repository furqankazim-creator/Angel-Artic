import { Platform } from 'react-native';

// Online pronunciation scoring is left out of the Google Play (Android) build, so no recording leaves
// the device and the Data Safety form can say "No data collected".
export const CLOUD_SCORING = Platform.OS !== 'android';
