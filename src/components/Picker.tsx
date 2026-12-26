import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { haptics } from '../haptics';
import { colors, radius, sizes, spacing, typography } from '../theme/tokens';

export type PickerOption<T extends string> = { value: T; label: string };

type PickerProps<T extends string> = {
  label: string;
  value: T | null;
  options: PickerOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  testID?: string;
};

// The Swift app's `.menu` pickers: a field showing the current choice that
// opens a list. A Modal works the same on iOS, Android and web. Changing
// the selection gives a selection haptic (spec 002).
export function Picker<T extends string>({
  label,
  value,
  options,
  onChange,
  placeholder = 'None',
  testID,
}: PickerProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  const pick = (next: T) => {
    setOpen(false);
    if (next === value) return;
    haptics.selection();
    onChange(next);
  };

  return (
    <>
      <Pressable
        testID={testID}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityHint="Opens a list to choose from"
        style={styles.field}
      >
        <Text style={[styles.value, !selected && styles.placeholder]} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={sizes.iconSm} color={colors.inkMuted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.scrim} onPress={() => setOpen(false)} accessibilityLabel="Close">
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(o) => o.value}
              renderItem={({ item }) => (
                <Pressable
                  testID={testID ? `${testID}-option-${item.value}` : undefined}
                  onPress={() => pick(item.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: item.value === value }}
                  style={styles.option}
                >
                  <Text style={styles.optionLabel}>{item.label}</Text>
                  {item.value === value ? (
                    <MaterialCommunityIcons
                      name="check"
                      size={sizes.iconSm}
                      color={colors.accent}
                    />
                  ) : null}
                </Pressable>
              )}
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: sizes.inputHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  value: { flexShrink: 1, fontSize: typography.size.base, color: colors.ink },
  placeholder: { color: colors.inkMuted },
  scrim: {
    flex: 1,
    backgroundColor: colors.scrim,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  sheet: {
    maxHeight: '70%',
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingVertical: spacing.sm,
  },
  sheetTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  option: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  optionLabel: { fontSize: typography.size.base, color: colors.ink },
});
