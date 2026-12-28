import Constants from 'expo-constants';
import { StyleSheet, Text } from 'react-native';

import { colors, typography } from '../theme/tokens';

// Spec 009, criterion 6 (as in cheap): which version and native build a
// phone is running. Web has no native build, so it shows the version only.
export function VersionStamp() {
  const version = Constants.expoConfig?.version ?? '0.0.0';
  const build = Constants.nativeBuildVersion;
  const label = build ? `v${version} (${build})` : `v${version}`;

  return (
    <Text style={styles.text} testID="version-stamp">
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: typography.size.xs, color: colors.inkMuted, textAlign: 'center' },
});
