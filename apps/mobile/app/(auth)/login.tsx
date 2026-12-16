import { Link } from 'expo-router';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { Button, ErrorBanner, Field, FormScreen, Heading, Muted } from '../../src/components/ui';
import { colors } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { errorMessage } from '../../src/utils/format';
import { validateEmail } from '../../src/validations/forms';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    const invalid = validateEmail(email) ?? (password ? null : 'Informe a senha.');
    if (invalid) return setError(invalid);
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
      // O redirecionamento acontece no layout quando a sessão é criada.
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <FormScreen safeTop>
      <View style={{ gap: 6, marginTop: 24, marginBottom: 8 }}>
        <Image
          source={require('../../assets/logo.png')}
          accessibilityLabel="vaijunto"
          resizeMode="contain"
          style={{ width: 200, height: 152, alignSelf: 'flex-start' }}
        />
        <Muted>Caronas entre Camaçari, Dias d'Ávila e Simões Filho.</Muted>
      </View>
      <Heading>Entrar</Heading>
      <ErrorBanner message={error} />
      <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" placeholder="voce@email.com" />
      <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry textContentType="password" placeholder="Sua senha" onSubmitEditing={handleLogin} />
      <Button title="Entrar" onPress={handleLogin} loading={loading} />
      <Link href="/cadastro" style={{ color: colors.primary, fontWeight: '700', textAlign: 'center', fontSize: 15 }}>
        Ainda não tem conta? Cadastre-se
      </Link>
    </FormScreen>
  );
}
