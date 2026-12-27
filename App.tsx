import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthStore } from './src/auth/store';
import { useExercisesStore } from './src/exercises/store';
import { MainTabs } from './src/navigation/MainTabs';
import { useProfilesStore } from './src/profiles/store';
import { useWorkoutsStore } from './src/workouts/store';
import { SignInScreen } from './src/screens/SignInScreen';
import { colors } from './src/theme/tokens';

// Specs 003/004: the account's profiles, exercises and workouts sync while it's signed
// in; unmounting on sign-out stops the listeners and clears the data.
function SignedIn({ uid }: { uid: string }) {
  useEffect(() => {
    useProfilesStore.getState().start(uid);
    useExercisesStore.getState().start(uid);
    useWorkoutsStore.getState().start(uid);
    return () => {
      useWorkoutsStore.getState().stop();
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
  // Swipe rows (spec 005) need gesture-handler's root view.
  return (
    <GestureHandlerRootView style={styles.flex} testID="gesture-root">
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Root />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});
