import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAuthStore } from './src/auth/store';
import { MainTabs } from './src/navigation/MainTabs';
import { SignInScreen } from './src/screens/SignInScreen';
import { colors } from './src/theme/tokens';

// Spec 001: nothing but the sign-in screen until an account is signed in.
function Root() {
  const status = useAuthStore((s) => s.status);
  if (status === 'initializing') {
    return (
      <View style={styles.loading} testID="auth-loading">
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (status === 'signedOut') return <SignInScreen />;
  return (
    <NavigationContainer>
      <MainTabs />
    </NavigationContainer>
  );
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
