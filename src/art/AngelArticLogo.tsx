import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, G } from 'react-native-svg';

export function AngelArticLogo({
  size = 46,
  style,
  borderRadius = 14,
}: {
  size?: number;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}) {
  const isCircle = borderRadius >= size / 2;
  const radius = isCircle ? Math.round(size / 2) : borderRadius;

  const containerStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: radius,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 4,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  };

  return (
    <View style={[containerStyle, style]} accessibilityLabel="Angel Artic logo">
      <Svg width={size} height={size} viewBox="0 0 512 512">
        <Defs>
          <LinearGradient id="speech" x1="128" y1="105" x2="393" y2="394" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#7565E8" />
            <Stop offset="1" stopColor="#5545C8" />
          </LinearGradient>
          <LinearGradient id="wave" x1="178" y1="255" x2="358" y2="255" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#FF817E" />
            <Stop offset="1" stopColor="#FFB15C" />
          </LinearGradient>
        </Defs>
        <Path d="M184 99C221 74 290 74 327 99" stroke="#E7AD42" strokeWidth="13" strokeLinecap="round" />
        <Path d="M199 99C227 86 277 86 305 99" stroke="#FFD989" strokeWidth="5" strokeLinecap="round" />
        <Path d="M126 176C94 159 64 162 42 185C69 184 87 194 105 212C73 205 48 217 32 243C62 233 84 238 107 255C77 255 57 271 49 297C75 279 98 278 121 289" stroke="#A9A1F4" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M386 176C418 159 448 162 470 185C443 184 425 194 407 212C439 205 464 217 480 243C450 233 428 238 405 255C435 255 455 271 463 297C437 279 414 278 391 289" stroke="#A9A1F4" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M135 145C135 127 150 112 168 112H346C364 112 379 127 379 145V310C379 328 364 343 346 343H238L194 384V343H168C150 343 135 328 135 310V145Z" fill="url(#speech)" />
        <G stroke="url(#wave)" strokeWidth="17" strokeLinecap="round">
          <Path d="M184 234V263" /><Path d="M222 210V286" /><Path d="M260 190V305" /><Path d="M298 214V282" /><Path d="M336 235V262" />
        </G>
        <Circle cx="260" cy="170" r="5" fill="#FFD989" />
      </Svg>
    </View>
  );
}
