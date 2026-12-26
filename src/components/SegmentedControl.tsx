import { Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../haptics';
import { colors, radius, sizes, spacing, typography } from '../theme/tokens';

type Segment<T> = { value: T; label: string };

type SegmentedControlProps<T> = {
  value: T;
  options: Segment<T>[];
  onChange: (value: T) => void;
  testID?: string;
};

// E.g. the Indoors / Outdoors toggle for distance exercises (spec 004).
export function SegmentedControl<T>({
  value,
  options,
  onChange,
  testID,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.track} accessibilityRole="tablist">
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.label}
            testID={testID ? `${testID}-${i}` : undefined}
            onPress={() => {
              if (selected) return;
              haptics.selection();
              onChange(option.value);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={[styles.segment, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.labelSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radius.input,
    padding: spacing.xxs,
    gap: spacing.xxs,
  },
  segment: {
    flex: 1,
    minHeight: sizes.touchTarget - spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.input - spacing.xxs,
  },
  selected: { backgroundColor: colors.surface },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
  labelSelected: { color: colors.ink },
});
