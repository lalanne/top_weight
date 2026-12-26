import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, sizes, spacing, typography } from '../theme/tokens';

type EmptyStateProps = {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  message: string;
  testID?: string;
};

export function EmptyState({ icon, title, message, testID }: EmptyStateProps) {
  return (
    <View
      testID={testID}
      style={styles.container}
      accessible
      accessibilityLabel={`${title}. ${message}`}
    >
      <MaterialCommunityIcons name={icon} size={sizes.iconLg} color={colors.inkMuted} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  title: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.ink,
    textAlign: 'center',
  },
  message: {
    fontSize: typography.size.base,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
});
