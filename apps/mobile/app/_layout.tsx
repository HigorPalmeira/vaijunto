import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../src/constants/theme';
import { AuthProvider } from '../src/features/auth/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen
          name="ride/[id]"
          options={{
            headerShown: true,
            title: 'Viagem',
            headerTintColor: colors.primary,
            headerStyle: { backgroundColor: colors.surface },
            headerTitleStyle: { color: colors.ink },
          }}
        />
      </Stack>
    </AuthProvider>
  );
}
