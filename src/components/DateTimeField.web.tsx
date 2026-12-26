import type { CSSProperties } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, sizes, spacing, typography } from '../theme/tokens';
import type { DateTimeFieldProps } from './DateTimeField.native';
import { toDateTimeLocalValue } from './formatDateTime';

// Web: the browser's own date + time picker (spec 002).
export function DateTimeField({ label, value, onChange, maximumDate, testID }: DateTimeFieldProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <input
        data-testid={testID}
        aria-label={label}
        type="datetime-local"
        value={toDateTimeLocalValue(value)}
        max={maximumDate ? toDateTimeLocalValue(maximumDate) : undefined}
        onChange={(e) => {
          if (e.target.value) onChange(new Date(e.target.value));
        }}
        style={inputStyle}
      />
    </View>
  );
}

const inputStyle: CSSProperties = {
  height: sizes.inputHeight,
  borderRadius: radius.input,
  border: `1px solid ${colors.border}`,
  backgroundColor: colors.surface,
  padding: `0 ${spacing.md}px`,
  fontSize: typography.size.base,
  color: colors.ink,
  boxSizing: 'border-box',
  width: '100%',
};

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
});
