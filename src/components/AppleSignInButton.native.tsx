import * as AppleAuthentication from 'expo-apple-authentication';
import { StyleSheet } from 'react-native';

import { radius, sizes } from '../theme/tokens';

type Props = { onPress: () => void; testID?: string };

// Apple's own button: its Human Interface Guidelines ask apps to use it.
// Only rendered where Apple sign-in is available (iOS; see authStore).
export function AppleSignInButton({ onPress, testID }: Props) {
  return (
    <AppleAuthentication.AppleAuthenticationButton
      testID={testID}
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={radius.input}
      style={styles.button}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({ button: { height: sizes.inputHeight, width: '100%' } });
