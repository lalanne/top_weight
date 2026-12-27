import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '../theme/tokens';
import { IconButton } from './IconButton';

type Props = { message: string; onDismiss: () => void; testID?: string };

export function ErrorBanner({ message, onDismiss, testID }: Props) {
  return (
    <View style={styles.banner} testID={testID} accessibilityRole="alert">
      <Text style={styles.text}>{message}</Text>
      <IconButton icon="close" label="Dismiss" onPress={onDismiss} color={colors.destructive} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.destructive,
    backgroundColor: colors.surface,
  },
  text: { flex: 1, fontSize: typography.size.sm, color: colors.destructive },
});
