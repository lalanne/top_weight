import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { haptics } from '../haptics';
import type { Profile } from '../profiles/types';
import { colors, radius, sizes, spacing, typography } from '../theme/tokens';
import { ProfileAvatar } from './ProfileAvatar';

type Props = {
  profiles: Profile[];
  photoUrls: Record<string, string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
};

// Spec 004: the household's profiles side by side, so switching to the
// next person is a single tap (CLAUDE.md's core family flow).
export function ProfileChips({ profiles, photoUrls, selectedId, onSelect }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup"
    >
      {profiles.map((p) => {
        const selected = p.id === selectedId;
        return (
          <Pressable
            key={p.id}
            testID={`profile-chip-${p.id}`}
            onPress={() => {
              if (selected) return;
              haptics.selection();
              onSelect(p.id);
            }}
            accessibilityRole="radio"
            accessibilityLabel={p.name}
            accessibilityState={{ selected }}
            style={[styles.chip, selected && styles.selected]}
          >
            <ProfileAvatar
              name={p.name}
              photoUri={photoUrls[p.id] ?? null}
              icon={p.avatarIcon}
              size={sizes.iconMd + spacing.sm}
              testID={`profile-chip-${p.id}-avatar`}
            />
            <Text style={[styles.name, selected && styles.nameSelected]} numberOfLines={1}>
              {p.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: sizes.touchTarget,
    paddingVertical: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  name: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  nameSelected: { color: colors.onAccent },
});
