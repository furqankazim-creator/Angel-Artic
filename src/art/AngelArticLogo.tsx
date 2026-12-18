import React from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';

// Built from assets/brand/angel-artic-logo-wide-source.png (the symbol part) by scripts/build-logo.cjs.
const MARK = require('../../assets/brand/logo-mark-256.png');

/** The Angel Artic logo (winged speech bubble with a halo), with no background. */
export function AngelArticLogo({
  size = 46,
  style,
  borderRadius = 14,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}) {
  const radius = borderRadius >= size / 2 ? Math.round(size / 2) : borderRadius;

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Angel Artic logo"
      style={[{
        width: size,
        height: size,
        borderRadius: radius,
      }, style]}
    >
      <Image source={MARK} style={{ width: size, height: size }} resizeMode="cover" />
    </View>
  );
}
