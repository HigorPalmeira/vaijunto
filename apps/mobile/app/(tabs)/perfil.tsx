import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Text } from 'react-native';
import { Button, ErrorBanner, Field, FormScreen, Heading, Loading, Muted } from '../../src/components/ui';
import { colors } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { getContact, getProfile, saveProfile } from '../../src/features/profile/api';
import { errorMessage, maskPhone } from '../../src/utils/format';
import { validateName, validatePhone } from '../../src/validations/forms';

export default function Perfil() {
  const { user, signOut } = useAuth();
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      Promise.all([getProfile(user.id), getContact(user.id)])
        .then(([profile, contact]) => {
          setName(profile?.display_name ?? '');
          setWhatsapp(contact ? maskPhone(contact.whatsapp_phone) : '');
        })
        .catch((e) => setError(errorMessage(e, 'Não foi possível carregar seu perfil.')))
        .finally(() => setLoading(false));
    }, [user]),
  );

  async function handleSave() {
    if (!user) return;
    const invalid = validateName(name) ?? validatePhone(whatsapp);
    if (invalid) return setError(invalid);
    setError(null);
    setSaving(true);
    try {
      await saveProfile(user.id, name, whatsapp.replace(/\D/g, ''));
      Alert.alert('Perfil atualizado');
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível salvar o perfil.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível sair.'));
    }
  }

  if (loading) return <Loading />;

  return (
    <FormScreen>
      <Heading>Seu perfil</Heading>
      <Text style={{ color: colors.muted, fontSize: 14 }}>{user?.email}</Text>
      <ErrorBanner message={error} />
      <Field label="Nome de exibição" value={name} onChangeText={setName} autoCapitalize="words" />
      <Field label="WhatsApp" value={whatsapp} onChangeText={(t) => setWhatsapp(maskPhone(t))} keyboardType="phone-pad" placeholder="(71) 99999-9999" />
      <Muted>Seu WhatsApp só aparece para quem tem reserva ativa em uma viagem sua.</Muted>
      <Button title="Salvar alterações" onPress={handleSave} loading={saving} />
      <Button title="Sair da conta" variant="danger" onPress={handleSignOut} />
    </FormScreen>
  );
}
