import { useState } from 'react';
import { View } from 'react-native';
import { lookupCep, type CepResult } from '../lib/viacep';
import { errorMessage } from '../utils/format';
import { Button, Field } from './ui';

const maskCep = (text: string) => {
  const d = text.replace(/\D/g, '').slice(0, 8);
  return d.length <= 5 ? d : `${d.slice(0, 5)}-${d.slice(5)}`;
};

/** Campo opcional de CEP (ViaCEP) que preenche bairro e cidade. Nunca bloqueia o preenchimento manual. */
export function CepAssist({ onFound }: { onFound: (result: CepResult) => void }) {
  const [cep, setCep] = useState('');
  const [loading, setLoading] = useState(false);
  const [hint, setHint] = useState('Opcional: preenche bairro e cidade. Não informe o CEP da sua casa.');

  async function handleSearch() {
    setLoading(true);
    try {
      const result = await lookupCep(cep);
      onFound(result);
      setHint(
        result.city
          ? `Preenchido: ${result.neighborhood || 'bairro não informado'}, ${result.city}.`
          : `${result.cityName || 'Essa cidade'} fica fora da região do app. Escolha a cidade manualmente.`,
      );
    } catch (e) {
      setHint(errorMessage(e, 'Não foi possível consultar o CEP. Preencha manualmente.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <Field
        label="CEP do local (opcional)"
        value={cep}
        onChangeText={(t) => setCep(maskCep(t))}
        keyboardType="number-pad"
        placeholder="42800-000"
        hint={hint}
      />
      <Button title="Buscar bairro e cidade" variant="secondary" onPress={handleSearch} loading={loading} disabled={cep.replace(/\D/g, '').length !== 8} />
    </View>
  );
}
