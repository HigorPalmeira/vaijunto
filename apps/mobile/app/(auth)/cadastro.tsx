import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Button, ErrorBanner, Field, FormScreen, Heading, Muted } from '../../src/components/ui';
import { colors } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { errorMessage, maskPhone } from '../../src/utils/format';
import { validateEmail, validateName, validatePassword, validatePhone } from '../../src/validations/forms';

export default function Cadastro() {
  const { signUp } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignUp() {
    const invalid = validateName(name) ?? validatePhone(whatsapp) ?? validateEmail(email) ?? validatePassword(password);
    if (invalid) return setError(invalid);
    setError(null);
    setLoading(true);
    try {
      const { needsEmailConfirmation } = await signUp({ email, password, displayName: name, whatsapp });
      if (needsEmailConfirmation) {
        Alert.alert('Confirme seu e-mail', 'Enviamos um link de confirmação. Depois de confirmar, é só entrar.');
        router.replace('/login');
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <FormScreen safeTop>
      <Heading>Criar conta</Heading>
      <Muted>Seu WhatsApp só aparece para quem reservar uma vaga na sua viagem.</Muted>
      <ErrorBanner message={error} />
      <Field label="Nome de exibição" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" placeholder="Como os outros vão te ver" />
      <Field label="WhatsApp" value={whatsapp} onChangeText={(t) => setWhatsapp(maskPhone(t))} keyboardType="phone-pad" placeholder="(71) 99999-9999" />
      <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" placeholder="voce@email.com" />
      <Field label="Senha" value={password} onChangeText={setPassword} secureTextEntry textContentType="newPassword" placeholder="Mínimo de 6 caracteres" />
      <Button title="Criar conta" onPress={handleSignUp} loading={loading} />
      <Link href="/login" style={{ color: colors.primary, fontWeight: '700', textAlign: 'center', fontSize: 15 }}>
        Já tenho conta
      </Link>
    </FormScreen>
  );
}
