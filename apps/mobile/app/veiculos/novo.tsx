import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, ErrorBanner, Field, FormScreen, Heading, Muted } from '../../src/components/ui';
import { useAuth } from '../../src/features/auth/AuthContext';
import { createVehicle } from '../../src/features/vehicles/api';
import { errorMessage } from '../../src/utils/format';
import { normalizePlate, validateVehicleForm } from '../../src/validations/forms';

export default function NovoVeiculo() {
  const router = useRouter();
  const { user } = useAuth();

  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [year, setYear] = useState('');
  const [plate, setPlate] = useState('');
  const [capacity, setCapacity] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!user) return <Redirect href="/login" />;

  async function handleSave() {
    const invalid = validateVehicleForm({ brand, model, color, year, plate, capacity });
    if (invalid) return setError(invalid);
    setError(null);
    setSaving(true);
    try {
      const vehicle = await createVehicle({
        driver_id: user!.id,
        brand: brand.trim(),
        model: model.trim(),
        color: color.trim(),
        fabrication_year: Number(year),
        license_plate: normalizePlate(plate),
        passenger_capacity: Number(capacity),
      });
      // Volta para "Publicar" já com o veículo novo selecionado.
      router.navigate({ pathname: '/publicar', params: { vehicleId: vehicle.id } });
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível cadastrar o veículo.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormScreen>
      <Heading>Cadastrar veículo</Heading>
      <Muted>Seus dados do veículo ficam salvos para as próximas viagens. A placa é visível só para você.</Muted>
      <ErrorBanner message={error} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Marca" value={brand} onChangeText={setBrand} placeholder="Fiat" /></View>
        <View style={{ flex: 1 }}><Field label="Modelo" value={model} onChangeText={setModel} placeholder="Argo" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Cor" value={color} onChangeText={setColor} placeholder="Prata" /></View>
        <View style={{ flex: 1 }}><Field label="Ano" value={year} onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="2020" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Placa" value={plate} onChangeText={(t) => setPlate(t.toUpperCase().slice(0, 8))} autoCapitalize="characters" autoCorrect={false} placeholder="ABC1D23" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Lugares p/ passageiros" value={capacity} onChangeText={(t) => setCapacity(t.replace(/\D/g, '').slice(0, 1))} keyboardType="number-pad" placeholder="4" />
        </View>
      </View>
      <Button title="Salvar veículo" onPress={handleSave} loading={saving} />
    </FormScreen>
  );
}
