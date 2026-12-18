import React from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';

// Built from assets/brand/angel-artic-logo-wide-source.png (the symbol part) by scripts/build-logo.cjs.
const MARK = require('../../assets/brand/logo-mark-256.png');

/**
 * The Angel Artic logo (winged speech bubble with a halo and star).
 * `background` puts it on a rounded badge, so every colour stays clear on a coloured bar;
 * leave it out for the logo with no background.
 */
export function AngelArticLogo({
  size = 46,
  style,
  borderRadius = 14,
  background,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
  background?: string;
}) {
  const mark = background ? Math.round(size * 0.9) : size;
  const radius = borderRadius >= size / 2 ? Math.round(size / 2) : borderRadius;

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Angel Artic logo"
      style={[{
        width: size,
        height: size,
        borderRadius: radius,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: background,
      }, style]}
    >
      <Image source={MARK} style={{ width: mark, height: mark }} resizeMode="contain" />
    </View>
  );
}
