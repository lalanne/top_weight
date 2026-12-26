import { useState } from 'react';
import type { KeyboardTypeOptions } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuthStore } from '../auth/store';
import { AppleSignInButton } from '../components/AppleSignInButton';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Screen } from '../components/Screen';
import { SegmentedControl } from '../components/SegmentedControl';
import { colors, radius, spacing, typography } from '../theme/tokens';

type Mode = 'signin' | 'register';
const EMAIL_KEYBOARD: KeyboardTypeOptions = 'email-address';

const messageOf = (e: unknown) =>
  (e as { message?: string })?.message ?? 'Something went wrong. Please try again.';

// Spec 001: the only screen a signed-out user sees.
export function SignInScreen() {
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const registerWithEmail = useAuthStore((s) => s.registerWithEmail);
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset);
  const appleAvailable = useAuthStore((s) => s.appleAvailable);
  const notice = useAuthStore((s) => s.notice);

  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [socialError, setSocialError] = useState<string | null>(null);
  const [resetSentTo, setResetSentTo] = useState<string | null>(null);

  const isSignIn = mode === 'signin';

  async function run(action: () => Promise<void>, onError: (message: string) => void) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      onError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }

  function social(signIn: () => Promise<void>) {
    setSocialError(null);
    return run(signIn, setSocialError);
  }

  function submit() {
    setFormError(null);
    setResetSentTo(null);
    return run(
      () => (isSignIn ? signInWithEmail(email, password) : registerWithEmail(email, password)),
      setFormError,
    );
  }

  async function forgotPassword() {
    setFormError(null);
    const address = email.trim();
    if (!address) {
      setFormError('Enter your email first.');
      return;
    }
    await run(async () => {
      await sendPasswordReset(address);
      setResetSentTo(address);
    }, setFormError);
  }

  return (
    <Screen title="Top Weight" testID="sign-in-screen">
      <Text style={styles.subtitle}>
        Sign in to log your family’s workouts and keep them on every device.
      </Text>

      {notice ? (
        <Text style={styles.notice} testID="auth-notice">
          {notice}
        </Text>
      ) : null}

      <View style={styles.group}>
        {appleAvailable ? (
          <AppleSignInButton onPress={() => social(signInWithApple)} testID="apple-button" />
        ) : null}
        <Button
          title="Continue with Google"
          variant="secondary"
          onPress={() => social(signInWithGoogle)}
          disabled={busy}
          testID="google-button"
        />
        {socialError ? (
          <Text style={styles.error} testID="social-error">
            {socialError}
          </Text>
        ) : null}
      </View>

      <View style={styles.group}>
        <SegmentedControl<Mode>
          value={mode}
          options={[
            { value: 'signin', label: 'Sign in' },
            { value: 'register', label: 'Create account' },
          ]}
          onChange={(next) => {
            setMode(next);
            setFormError(null);
            setResetSentTo(null);
          }}
          testID="mode"
        />
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType={EMAIL_KEYBOARD}
          testID="email-input"
        />
        <Input
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          error={formError}
          testID="password-input"
        />
        {isSignIn ? (
          <Pressable
            onPress={forgotPassword}
            accessibilityRole="button"
            hitSlop={spacing.sm}
            testID="forgot-password"
          >
            <Text style={styles.link}>Forgot password?</Text>
          </Pressable>
        ) : null}
        {resetSentTo ? (
          <Text style={styles.confirmation} testID="reset-confirmation">
            If an account exists for {resetSentTo}, a reset link is on its way.
          </Text>
        ) : null}
        <Button
          title={isSignIn ? 'Sign in' : 'Create account'}
          onPress={submit}
          disabled={busy}
          testID="submit-button"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: { fontSize: typography.size.base, color: colors.inkSecondary },
  group: { gap: spacing.sm },
  notice: {
    fontSize: typography.size.sm,
    color: colors.ink,
    backgroundColor: colors.accentSoft,
    padding: spacing.md,
    borderRadius: radius.input,
  },
  error: { fontSize: typography.size.sm, color: colors.destructive },
  link: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.accent,
    textAlign: 'right',
  },
  confirmation: { fontSize: typography.size.sm, color: colors.inkSecondary },
});
