import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { haptics } from '../haptics';
import { colors, sizes, spacing, typography } from '../theme/tokens';
import { clamp, formatStepperValue, parseStepperInput, stepValue } from './stepperValue';

type StepperFieldProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  /** Decimal places shown, e.g. 1 for kg (0.5 steps), 0 for reps. */
  decimals: number;
  testID?: string;
};

// Spec 002 — ports the Swift app's StepperField: −/+ buttons with a light
// haptic, tap the number to type, "," or "." as decimal separator, value
// updated live while typing, clamped to [min, max].
export function StepperField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  decimals,
  testID,
}: StepperFieldProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const atMin = value <= min;
  const atMax = value >= max;
  const id = (suffix: string) => (testID ? `${testID}-${suffix}` : undefined);

  const press = (direction: 1 | -1) => {
    haptics.light();
    onChange(stepValue(value, step, direction, min, max));
  };

  const changeText = (next: string) => {
    setText(next);
    const parsed = parseStepperInput(next);
    if (parsed !== null) onChange(clamp(parsed, min, max));
  };

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.controls}>
        <Pressable
          testID={id('decrement')}
          onPress={() => press(-1)}
          disabled={atMin}
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          accessibilityState={{ disabled: atMin }}
          hitSlop={spacing.sm}
          style={styles.button}
        >
          <MaterialCommunityIcons
            name="minus-circle"
            size={sizes.iconMd}
            color={atMin ? colors.inkMuted : colors.accent}
          />
        </Pressable>
        {editing ? (
          <TextInput
            testID={id('input')}
            value={text}
            onChangeText={changeText}
            onBlur={() => setEditing(false)}
            onSubmitEditing={() => setEditing(false)}
            keyboardType="decimal-pad"
            autoFocus
            selectTextOnFocus
            accessibilityLabel={label}
            style={[styles.value, styles.input]}
          />
        ) : (
          <Pressable
            testID={id('value')}
            onPress={() => {
              setText(formatStepperValue(value, decimals));
              setEditing(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${formatStepperValue(value, decimals)}`}
            accessibilityHint="Tap to type a value"
          >
            <Text style={styles.value}>{formatStepperValue(value, decimals)}</Text>
          </Pressable>
        )}
        <Pressable
          testID={id('increment')}
          onPress={() => press(1)}
          disabled={atMax}
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          accessibilityState={{ disabled: atMax }}
          hitSlop={spacing.sm}
          style={styles.button}
        >
          <MaterialCommunityIcons
            name="plus-circle"
            size={sizes.iconMd}
            color={atMax ? colors.inkMuted : colors.accent}
          />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: sizes.touchTarget,
  },
  label: {
    flexShrink: 1,
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  button: {
    minWidth: sizes.touchTarget,
    minHeight: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    minWidth: sizes.stepperValueMinWidth,
    textAlign: 'center',
    fontSize: typography.size.xl,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
  },
  input: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.accent,
    paddingVertical: 0,
  },
});
