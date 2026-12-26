import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, sizes, spacing, typography } from '../theme/tokens';
import { Button } from './Button';
import { formatDateTime } from './formatDateTime';

export type DateTimeFieldProps = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date;
  testID?: string;
};

// Native date + time picker (spec 002). iOS shows one inline date-and-time
// picker; Android has no combined mode, so it asks for the date and then
// the time.
export function DateTimeField({ label, value, onChange, maximumDate, testID }: DateTimeFieldProps) {
  const [mode, setMode] = useState<'closed' | 'date' | 'time' | 'datetime'>('closed');
  const open = () => setMode(Platform.OS === 'android' ? 'date' : 'datetime');

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        testID={testID}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatDateTime(value)}`}
        style={styles.field}
      >
        <Text style={styles.value}>{formatDateTime(value)}</Text>
      </Pressable>
      {mode !== 'closed' && (
        <View>
          <DateTimePicker
            testID={testID ? `${testID}-picker` : undefined}
            value={value}
            mode={mode}
            maximumDate={maximumDate}
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onValueChange={(_event, picked) => {
              onChange(picked);
              // Android has no combined mode: date first, then time.
              if (Platform.OS === 'android') setMode(mode === 'date' ? 'time' : 'closed');
            }}
            onDismiss={() => setMode('closed')}
          />
          {Platform.OS === 'ios' && (
            <Button
              title="Done"
              variant="secondary"
              onPress={() => setMode('closed')}
              testID={testID ? `${testID}-done` : undefined}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.inkSecondary,
  },
  field: {
    minHeight: sizes.inputHeight,
    justifyContent: 'center',
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  value: { fontSize: typography.size.base, color: colors.ink },
});
