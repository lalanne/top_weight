import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../haptics';
import type { Profile } from '../profiles/types';
import { colors, radius, sizes, spacing, typography } from '../theme/tokens';
import { ProfileAvatar } from './ProfileAvatar';

type Props = {
  profiles: Profile[];
  photoUrls: Record<string, string>;
  selectedIds: string[];
  /** Line color per profile; doubles as the chart's legend. */
  colorOf: (id: string) => string;
  onToggle: (id: string) => void;
  testID: string;
};

// Spec 007: Compare's multi-select of profiles. Each chip shows avatar,
// name and its line's color, so the row is also the legend.
export function ProfileToggles({
  profiles,
  photoUrls,
  selectedIds,
  colorOf,
  onToggle,
  testID,
}: Props) {
  return (
    <View style={styles.wrap}>
      {profiles.map((p) => {
        const selected = selectedIds.includes(p.id);
        return (
          <Pressable
            key={p.id}
            testID={`${testID}-${p.id}`}
            onPress={() => {
              haptics.selection();
              onToggle(p.id);
            }}
            accessibilityRole="checkbox"
            accessibilityLabel={p.name}
            accessibilityState={{ selected, checked: selected }}
            style={[styles.chip, selected && { borderColor: colorOf(p.id) }]}
          >
            <View
              style={[styles.swatch, { backgroundColor: selected ? colorOf(p.id) : colors.border }]}
            />
            <ProfileAvatar
              name={p.name}
              photoUri={photoUrls[p.id] ?? null}
              icon={p.avatarIcon}
              size={sizes.iconMd}
              testID={`${testID}-${p.id}-avatar`}
            />
            <Text style={[styles.name, !selected && styles.off]}>{p.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  swatch: {
    width: spacing.sm + spacing.xs,
    height: spacing.sm + spacing.xs,
    borderRadius: radius.pill,
  },
  name: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  off: { color: colors.inkMuted },
});
