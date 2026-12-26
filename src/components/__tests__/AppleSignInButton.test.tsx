// Spec 001, criterion 10: Apple's own button on iOS, a plain one on web.
import { fireEvent, render, screen } from '@testing-library/react-native';

import { AppleSignInButton } from '../AppleSignInButton.native';
import { AppleSignInButton as WebAppleSignInButton } from '../AppleSignInButton.web';

const mockButton = jest.fn();
jest.mock('expo-apple-authentication', () => {
  const { Pressable } = require('react-native');
  return {
    AppleAuthenticationButton: (props: { onPress: () => void; testID?: string }) => {
      mockButton(props);
      return <Pressable testID={props.testID} onPress={props.onPress} />;
    },
    AppleAuthenticationButtonType: { SIGN_IN: 0, CONTINUE: 1 },
    AppleAuthenticationButtonStyle: { WHITE: 0, WHITE_OUTLINE: 1, BLACK: 2 },
  };
});

describe('AppleSignInButton', () => {
  it('renders Apple’s native "Continue with Apple" button on iOS', async () => {
    const onPress = jest.fn();
    await render(<AppleSignInButton onPress={onPress} testID="apple-button" />);
    expect(mockButton).toHaveBeenCalledWith(
      expect.objectContaining({ buttonType: 1, buttonStyle: 2, cornerRadius: 10 }),
    );
    await fireEvent.press(screen.getByTestId('apple-button'));
    expect(onPress).toHaveBeenCalled();
  });

  it('renders a labelled button on web', async () => {
    const onPress = jest.fn();
    await render(<WebAppleSignInButton onPress={onPress} testID="apple-button" />);
    expect(screen.getByText('Continue with Apple')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('apple-button'));
    expect(onPress).toHaveBeenCalled();
  });
});
