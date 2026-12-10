import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Button, Chip, ChipRow, ErrorBanner, Field, FormScreen, Heading, Label, Loading, Muted } from '../../src/components/ui';
import { CITIES, colors, SHIFTS } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { createRide } from '../../src/features/rides/api';
import { createVehicle, listMyVehicles } from '../../src/features/vehicles/api';
import type { Shift, Vehicle } from '../../src/types/types';
import { errorMessage, maskDate, maskTime, parseDateTimeBR, parseMoney } from '../../src/utils/format';
import { validatePlate, validateRideForm } from '../../src/validations/forms';

const NEW = 'new';

export default function Publicar() {
  const router = useRouter();
  const { user } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(true);
  const [vehicleId, setVehicleId] = useState<string>(NEW);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [color, setColor] = useState('');
  const [plate, setPlate] = useState('');
  const [capacity, setCapacity] = useState('');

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
          setVehicleId((current) => (current === NEW && list.length > 0 ? list[0].id : current));
        })
        .catch((e) => setError(errorMessage(e)))
        .finally(() => setLoadingVehicles(false));
    }, [user]),
  );

  const selected = vehicles.find((v) => v.id === vehicleId);
  const maxSeats = selected ? selected.passenger_capacity : Number(capacity) || 1;

  async function handlePublish() {
    if (!user) return;
    setError(null);

    let vehicleData: { brand: string; model: string; fabrication_year: number; color: string; license_plate: string; passenger_capacity: number } | null = null;
    if (!selected) {
      const y = Number(year);
      const c = Number(capacity);
      const plateError = validatePlate(plate);
      if (brand.trim().length < 2 || model.trim().length < 1 || color.trim().length < 2) return setError('Preencha marca, modelo e cor do veículo.');
      if (!Number.isInteger(y) || y < 1980 || y > new Date().getFullYear() + 1) return setError('Informe um ano de fabricação válido.');
      if (plateError) return setError(plateError);
      if (!Number.isInteger(c) || c < 1 || c > 7) return setError('A capacidade de passageiros deve ficar entre 1 e 7.');
      vehicleData = { brand: brand.trim(), model: model.trim(), fabrication_year: y, color: color.trim(), license_plate: plate.trim().toUpperCase().replace('-', ''), passenger_capacity: c };
    }

    const invalid = validateRideForm(
      { originCity, originNeighborhood, originPoint, destinationCity, destinationNeighborhood, destinationPoint, date, time, seats, contribution },
      selected ? selected.passenger_capacity : vehicleData!.passenger_capacity,
    );
    if (invalid) return setError(invalid);

    setSaving(true);
    try {
      const vehicle = selected ?? (await createVehicle({ ...vehicleData!, driver_id: user.id }));
      const ride = await createRide({
        driver_id: user.id,
        vehicle_id: vehicle.id,
        vehicle_description: `${vehicle.brand} ${vehicle.model} ${vehicle.color}`,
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
      setVehicles((list) => (list.some((v) => v.id === vehicle.id) ? list : [...list, vehicle]));
      setVehicleId(vehicle.id);
      router.push(`/ride/${ride.id}`);
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível publicar a viagem.'));
    } finally {
      setSaving(false);
    }
  }

  if (loadingVehicles) return <Loading />;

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
          <Chip label="Novo veículo" selected={vehicleId === NEW} onPress={() => setVehicleId(NEW)} />
        </ChipRow>
      </View>

      {!selected && (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="Marca" value={brand} onChangeText={setBrand} placeholder="Fiat" /></View>
            <View style={{ flex: 1 }}><Field label="Modelo" value={model} onChangeText={setModel} placeholder="Argo" /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="Cor" value={color} onChangeText={setColor} placeholder="Prata" /></View>
            <View style={{ flex: 1 }}><Field label="Ano" value={year} onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="2020" /></View>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label="Placa" value={plate} onChangeText={(t) => setPlate(t.toUpperCase().slice(0, 8))} autoCapitalize="characters" placeholder="ABC1D23" hint="Só você vê a placa." /></View>
            <View style={{ flex: 1 }}><Field label="Lugares p/ passageiros" value={capacity} onChangeText={(t) => setCapacity(t.replace(/\D/g, '').slice(0, 1))} keyboardType="number-pad" placeholder="4" /></View>
          </View>
        </View>
      )}

      <Section title="Saída">
        <Label>Cidade</Label>
        <ChipRow>{CITIES.map((c) => <Chip key={c} label={c} selected={originCity === c} onPress={() => setOriginCity(c)} />)}</ChipRow>
        <Field label="Bairro" value={originNeighborhood} onChangeText={setOriginNeighborhood} placeholder="Ex.: Gravatá" />
        <Field label="Ponto de encontro" value={originPoint} onChangeText={setOriginPoint} placeholder="Ex.: Praça da Matriz" />
      </Section>

      <Section title="Chegada">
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

      <Button title="Publicar viagem" onPress={handlePublish} loading={saving} />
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
