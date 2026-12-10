import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../src/constants/theme';
import { AuthProvider } from '../src/features/auth/AuthContext';

const headerOptions = {
  headerShown: true,
  headerTintColor: colors.primary,
  headerStyle: { backgroundColor: colors.surface },
  headerTitleStyle: { color: colors.ink },
} as const;

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="ride/[id]" options={{ ...headerOptions, title: 'Viagem' }} />
        <Stack.Screen name="veiculos/novo" options={{ ...headerOptions, title: 'Novo veículo' }} />
      </Stack>
    </AuthProvider>
  );
}
