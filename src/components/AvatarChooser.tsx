import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { haptics } from '../haptics';
import { colors, radius, sizes, spacing } from '../theme/tokens';
import { AVATAR_ICONS } from './ProfileAvatar';

type Props = { value: string | null; onChange: (icon: string | null) => void };

const KEYS = Object.keys(AVATAR_ICONS);

// Spec 003: "no avatar" (initials) plus the ten presets.
export function AvatarChooser({ value, onChange }: Props) {
  const choose = (next: string | null) => {
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {[null, ...KEYS].map((key) => {
        const selected = key === value;
        return (
          <Pressable
            key={key ?? 'none'}
            testID={`avatar-${key ?? 'none'}`}
            onPress={() => choose(key)}
            accessibilityRole="radio"
            accessibilityLabel={key ?? 'No avatar (initials)'}
            accessibilityState={{ selected }}
            style={[styles.option, selected && styles.selected]}
          >
            <MaterialCommunityIcons
              name={key ? AVATAR_ICONS[key] : 'format-letter-case'}
              size={sizes.iconMd}
              color={selected ? colors.onAccent : colors.accent}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    width: sizes.touchTarget + spacing.sm,
    height: sizes.touchTarget + spacing.sm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  selected: { backgroundColor: colors.accent },
});
