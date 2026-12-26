import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Scaffold placeholder. Spec 001 adds the sign-in gate, spec 002 the design
// tokens and the five tabs (Record, History, Tops, Evolution, Compare).
export default function App() {
  return (
    <SafeAreaProvider>
      <View testID="app-root" style={styles.root}>
        <StatusBar style="dark" />
        <Text style={styles.title}>Top Weight</Text>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '600' },
});
