import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { CepAssist } from '../../src/components/CepAssist';
import { Button, Chip, ChipRow, EmptyState, ErrorBanner, Field, FormScreen, Heading, Label, Loading, Muted } from '../../src/components/ui';
import { CITIES, colors, SHIFTS } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { createRide } from '../../src/features/rides/api';
import { listMyVehicles } from '../../src/features/vehicles/api';
import type { CepResult } from '../../src/lib/viacep';
import type { Shift, Vehicle } from '../../src/types/types';
import { errorMessage, maskDate, maskTime, parseDateTimeBR, parseMoney } from '../../src/utils/format';
import { validateRideForm } from '../../src/validations/forms';

export default function Publicar() {
  const router = useRouter();
  const { user } = useAuth();
  // Quando volta da tela "Cadastrar veículo", ela informa o veículo recém-criado.
  const { vehicleId: newVehicleId } = useLocalSearchParams<{ vehicleId?: string }>();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [vehicleId, setVehicleId] = useState('');

  const [originCity, setOriginCity] = useState('');
  const [originNeighborhood, setOriginNeighborhood] = useState('');
  const [originPoint, setOriginPoint] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [destinationNeighborhood, setDestinationNeighborhood] = useState('');
  const [destinationPoint, setDestinationPoint] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [shift, setShift] = useState<Shift>('06h');
  const [seats, setSeats] = useState(1);
  const [contribution, setContribution] = useState('0');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!user) return;
      listMyVehicles(user.id)
        .then((list) => {
          setVehicles(list);
          setVehicleId((current) => {
            if (newVehicleId && list.some((v) => v.id === newVehicleId)) return newVehicleId;
            if (list.some((v) => v.id === current)) return current;
            return list[0]?.id ?? '';
          });
          if (newVehicleId) router.setParams({ vehicleId: undefined });
        })
        .catch((e) => setError(errorMessage(e, 'Não foi possível carregar seus veículos.')))
        .finally(() => setLoadingVehicles(false));
    }, [user, newVehicleId, router]),
  );

  const selected = vehicles.find((v) => v.id === vehicleId);

  function fillOrigin(r: CepResult) {
    if (r.neighborhood) setOriginNeighborhood(r.neighborhood);
    if (r.city) setOriginCity(r.city);
  }

  function fillDestination(r: CepResult) {
    if (r.neighborhood) setDestinationNeighborhood(r.neighborhood);
    if (r.city) setDestinationCity(r.city);
  }

  async function handlePublish() {
    if (!user || !selected) return;
    setError(null);

    const invalid = validateRideForm(
      { originCity, originNeighborhood, originPoint, destinationCity, destinationNeighborhood, destinationPoint, date, time, seats, contribution },
      selected.passenger_capacity,
    );
    if (invalid) return setError(invalid);

    setSaving(true);
    try {
      const ride = await createRide({
        driver_id: user.id,
        vehicle_id: selected.id,
        vehicle_description: `${selected.brand} ${selected.model} ${selected.color}`,
        origin_city: originCity,
        origin_neighborhood: originNeighborhood.trim(),
        origin_point: originPoint.trim(),
        destination_city: destinationCity,
        destination_neighborhood: destinationNeighborhood.trim(),
        destination_point: destinationPoint.trim(),
        departure_at: parseDateTimeBR(date, time)!.toISOString(),
        shift,
        seats_total: seats,
        seats_available: seats,
        suggested_contribution: parseMoney(contribution) ?? 0,
      });
      Alert.alert('Viagem publicada', 'Ela já aparece para os passageiros.');
      setOriginNeighborhood(''); setOriginPoint(''); setDestinationNeighborhood(''); setDestinationPoint(''); setDate(''); setTime(''); setSeats(1);
      router.push(`/ride/${ride.id}`);
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível publicar a viagem.'));
    } finally {
      setSaving(false);
    }
  }

  if (loadingVehicles) return <Loading />;

  if (vehicles.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }}>
        <ErrorBanner message={error} />
        <EmptyState
          title="Cadastre seu veículo primeiro"
          message="Para publicar uma viagem você precisa ter um veículo cadastrado. Leva menos de um minuto."
          action={<Button title="Cadastrar veículo" onPress={() => router.push('/veiculos/novo')} />}
        />
      </View>
    );
  }

  const maxSeats = selected?.passenger_capacity ?? 1;

  return (
    <FormScreen>
      <Heading>Publicar viagem</Heading>
      <Muted>Use pontos de encontro em locais públicos. O app não processa pagamentos: a contribuição é combinada direto com os passageiros.</Muted>
      <ErrorBanner message={error} />

      <View style={{ gap: 8 }}>
        <Label>Veículo</Label>
        <ChipRow>
          {vehicles.map((v) => (
            <Chip key={v.id} label={`${v.model} · ${v.color}`} selected={vehicleId === v.id} onPress={() => { setVehicleId(v.id); setSeats((s) => Math.min(s, v.passenger_capacity)); }} />
          ))}
          <Chip label="+ Novo veículo" selected={false} onPress={() => router.push('/veiculos/novo')} />
        </ChipRow>
      </View>

      <Section title="Saída">
        <CepAssist onFound={fillOrigin} />
        <Label>Cidade</Label>
        <ChipRow>{CITIES.map((c) => <Chip key={c} label={c} selected={originCity === c} onPress={() => setOriginCity(c)} />)}</ChipRow>
        <Field label="Bairro" value={originNeighborhood} onChangeText={setOriginNeighborhood} placeholder="Ex.: Gravatá" />
        <Field label="Ponto de encontro" value={originPoint} onChangeText={setOriginPoint} placeholder="Ex.: Praça da Matriz" />
      </Section>

      <Section title="Chegada">
        <CepAssist onFound={fillDestination} />
        <Label>Cidade</Label>
        <ChipRow>{CITIES.map((c) => <Chip key={c} label={c} selected={destinationCity === c} onPress={() => setDestinationCity(c)} />)}</ChipRow>
        <Field label="Bairro" value={destinationNeighborhood} onChangeText={setDestinationNeighborhood} placeholder="Ex.: Polo Petroquímico" />
        <Field label="Ponto de chegada" value={destinationPoint} onChangeText={setDestinationPoint} placeholder="Ex.: Portaria principal" />
      </Section>

      <Section title="Quando">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 2 }}><Field label="Data" value={date} onChangeText={(t) => setDate(maskDate(t))} keyboardType="number-pad" placeholder="DD/MM/AAAA" /></View>
          <View style={{ flex: 1 }}><Field label="Horário" value={time} onChangeText={(t) => setTime(maskTime(t))} keyboardType="number-pad" placeholder="05:30" /></View>
        </View>
        <Muted>Horário de Bahia (Camaçari e região).</Muted>
        <Label>Turno de trabalho</Label>
        <ChipRow>{SHIFTS.map((s) => <Chip key={s} label={`Turno ${s}`} selected={shift === s} onPress={() => setShift(s)} />)}</ChipRow>
      </Section>

      <Section title="Vagas e contribuição">
        <Label>Vagas oferecidas</Label>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Stepper label="−" onPress={() => setSeats((s) => Math.max(1, s - 1))} />
          <Text style={{ fontSize: 24, fontWeight: '800', color: colors.ink, minWidth: 28, textAlign: 'center' }}>{seats}</Text>
          <Stepper label="+" onPress={() => setSeats((s) => Math.min(maxSeats, s + 1))} />
        </View>
        <Field label="Contribuição sugerida (R$)" value={contribution} onChangeText={setContribution} keyboardType="decimal-pad" placeholder="0,00" hint="Valor por passageiro. Use 0 se não houver." />
      </Section>

      <Button title="Publicar viagem" onPress={handlePublish} loading={saving} disabled={!selected} />
    </FormScreen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 16 }}>
      <Text style={{ fontSize: 18, fontWeight: '800', color: colors.ink }}>{title}</Text>
      {children}
    </View>
  );
}

function Stepper({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label === '+' ? 'Mais uma vaga' : 'Menos uma vaga'}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: colors.primary }}>{label}</Text>
    </Pressable>
  );
}
