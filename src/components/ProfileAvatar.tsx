import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, sizes, typography } from '../theme/tokens';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

// Spec 003's ten preset avatars, keyed by the value stored on a profile.
// Each maps one-to-one from the Swift app's SF Symbol (see the table in
// specs/003-profiles-and-exercises.md); spec 008 relies on the same keys.
export const AVATAR_ICONS: Record<string, IconName> = {
  person: 'account',
  personCircle: 'account-circle',
  run: 'run',
  strength: 'weight-lifter',
  dumbbell: 'dumbbell',
  heart: 'heart',
  star: 'star',
  bolt: 'lightning-bolt',
  flame: 'fire',
  trophy: 'trophy',
};

/** First letters of the first two words, upper-cased; "?" for an empty name. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

type ProfileAvatarProps = {
  name: string;
  photoUri?: string | null;
  icon?: string | null;
  size?: number;
  testID?: string;
};

// Photo, else preset icon, else initials (spec 003, criterion 4).
export function ProfileAvatar({
  name,
  photoUri,
  icon,
  size = sizes.iconMd,
  testID,
}: ProfileAvatarProps) {
  const circle = { width: size, height: size, borderRadius: size / 2 };
  const id = (suffix: string) => (testID ? `${testID}-${suffix}` : undefined);
  const iconName = icon ? AVATAR_ICONS[icon] : undefined;

  if (photoUri) {
    return (
      <Image
        testID={id('photo')}
        source={{ uri: photoUri }}
        style={circle}
        accessibilityLabel={name}
      />
    );
  }
  return (
    <View style={[styles.circle, circle]} accessible accessibilityLabel={name}>
      {iconName ? (
        <MaterialCommunityIcons
          testID={id('icon')}
          name={iconName}
          size={size * 0.6}
          color={colors.accent}
        />
      ) : (
        <Text testID={id('initials')} style={[styles.initials, { fontSize: size * 0.4 }]}>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.accent,
    fontWeight: typography.weight.semibold,
  },
});
