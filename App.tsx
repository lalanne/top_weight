import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthStore } from './src/auth/store';
import { useExercisesStore } from './src/exercises/store';
import { MainTabs } from './src/navigation/MainTabs';
import { useProfilesStore } from './src/profiles/store';
import { SignInScreen } from './src/screens/SignInScreen';
import { colors } from './src/theme/tokens';

// Spec 003: the account's profiles and exercises sync while it's signed
// in; unmounting on sign-out stops the listeners and clears the data.
function SignedIn({ uid }: { uid: string }) {
  useEffect(() => {
    useProfilesStore.getState().start(uid);
    useExercisesStore.getState().start(uid);
    return () => {
      useProfilesStore.getState().stop();
      useExercisesStore.getState().stop();
    };
  }, [uid]);
  return (
    <NavigationContainer>
      <MainTabs />
    </NavigationContainer>
  );
}

// Spec 001: nothing but the sign-in screen until an account is signed in.
function Root() {
  const status = useAuthStore((s) => s.status);
  const uid = useAuthStore((s) => s.user?.uid ?? null);
  if (status === 'initializing') {
    return (
      <View style={styles.loading} testID="auth-loading">
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (status === 'signedOut' || !uid) return <SignInScreen />;
  return <SignedIn uid={uid} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Root />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
