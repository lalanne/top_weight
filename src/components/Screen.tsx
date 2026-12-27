import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing, typography } from '../theme/tokens';

type ScreenProps = {
  title?: string;
  /** Shown at the end of the title row, e.g. the account button. */
  headerRight?: ReactNode;
  children: ReactNode;
  testID?: string;
  /** false when the screen brings its own list (a SectionList can't sit
   * inside a ScrollView); the content then fills the screen. */
  scroll?: boolean;
};

// Every top-level screen renders through here: safe-area top inset, a
// large title, keyboard avoidance, and tap-outside / drag to dismiss the
// keyboard (cheap learned the last two the hard way on a real device).
export function Screen({ title, headerRight, children, testID, scroll = true }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const contentStyle = [
    styles.content,
    Platform.OS === 'web' && styles.webContent,
    { paddingTop: insets.top + spacing.md },
  ];
  const header =
    title || headerRight ? (
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {headerRight}
      </View>
    ) : null;

  if (!scroll) {
    return (
      <View testID={testID} style={[styles.flex, ...contentStyle, styles.fixed]}>
        {header}
        {children}
      </View>
    );
  }
  return (
    <KeyboardAvoidingView
      testID={testID}
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={contentStyle}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {header}
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  // Phone-width layout on web (spec 010): don't stretch across a monitor.
  webContent: { maxWidth: 560, width: '100%', alignSelf: 'center' },
  // Without a ScrollView the list scrolls itself, so no bottom padding.
  fixed: { paddingBottom: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: {
    flexShrink: 1,
    fontSize: typography.size.display,
    fontWeight: typography.weight.bold,
    color: colors.ink,
  },
});
