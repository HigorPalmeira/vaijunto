import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, cardStyle, ErrorBanner, ErrorState, Loading, Muted, ShiftBadge, StatusBadge } from '../../src/components/ui';
import { colors } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { cancelBooking, getMyActiveBooking, listRidePassengers, reserveSeat } from '../../src/features/bookings/api';
import { getContact, getProfile } from '../../src/features/profile/api';
import { cancelRide, getRide } from '../../src/features/rides/api';
import type { Booking, Ride } from '../../src/types/types';
import { errorMessage, formatBRL, formatDay, formatTime, whatsappUrl } from '../../src/utils/format';

type Passengers = Awaited<ReturnType<typeof listRidePassengers>>;

export default function RideDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [ride, setRide] = useState<Ride | null>(null);
  const [driverName, setDriverName] = useState('Motorista');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [passengers, setPassengers] = useState<Passengers>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user || !id) return;
    try {
      setLoadError(null);
      const r = await getRide(id);
      setRide(r);
      if (!r) return;
      const [profile, myBooking] = await Promise.all([getProfile(r.driver_id), getMyActiveBooking(r.id, user.id)]);
      setDriverName(profile?.display_name ?? 'Motorista');
      setBooking(myBooking);
      setPassengers(r.driver_id === user.id ? await listRidePassengers(r.id) : []);
    } catch (e) {
      setLoadError(errorMessage(e, 'Não foi possível carregar a viagem.'));
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function run(action: () => Promise<void>, failMessage: string) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await load();
    } catch (e) {
      setActionError(errorMessage(e, failMessage));
    } finally {
      setBusy(false);
    }
  }

  function confirm(
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void
) {
  if (Platform.OS === 'web') {
    const confirmed = window.confirm(`${title}\n\n${message}`);

    if (confirmed) {
      onConfirm();
    }

    return;
  }

  Alert.alert(title, message, [
    { text: 'Voltar', style: 'cancel' },
    {
      text: confirmLabel,
      style: 'destructive',
      onPress: onConfirm,
    },
  ]);
}

  async function openWhatsapp() {
    if (!ride) return;
    try {
      const contact = await getContact(ride.driver_id);
      if (!contact) {
        return setActionError('O WhatsApp do motorista não está disponível. Tente de novo em instantes.');
      }
      const when = `${formatDay(ride.departure_at)} às ${formatTime(ride.departure_at)}`;
      await Linking.openURL(whatsappUrl(contact.whatsapp_phone, `Oi! Reservei uma vaga na sua carona de ${when} (vaijunto).`));
    } catch (e) {
      setActionError(errorMessage(e, 'Não foi possível abrir o WhatsApp.'));
    }
  }

  if (loading) return <Loading />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => { setLoading(true); load(); }} />;
  if (!ride || !user) {
    return <ErrorState message="Esta viagem não existe ou não está mais disponível." onRetry={() => router.back()} />;
  }

  const isDriver = ride.driver_id === user.id;
  const open = ride.status === 'awaiting';
  const canReserve = !isDriver && !booking && open && ride.seats_available > 0;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <View style={[cardStyle, { gap: 12 }]}>
        <View style={styles.row}>
          <View>
            <Text style={styles.time}>{formatTime(ride.departure_at)}</Text>
            <Text style={styles.muted}>{formatDay(ride.departure_at)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 6 }}>
            <ShiftBadge shift={ride.shift} />
            {!open && <StatusBadge label={ride.status === 'cancelled' ? 'Viagem cancelada' : 'Concluída'} tone={ride.status === 'cancelled' ? 'danger' : 'neutral'} />}
          </View>
        </View>
      </View>

      <View style={[cardStyle, { gap: 16 }]}>
        <Stop kind="origin" title="Saída" neighborhood={ride.origin_neighborhood} city={ride.origin_city} point={ride.origin_point} />
        <Stop kind="destination" title="Chegada" neighborhood={ride.destination_neighborhood} city={ride.destination_city} point={ride.destination_point} />
      </View>

      <View style={[cardStyle, { gap: 10 }]}>
        <Info label="Motorista" value={isDriver ? `${driverName} (você)` : driverName} />
        <Info label="Veículo" value={ride.vehicle_description} />
        <Info label="Vagas livres" value={`${ride.seats_available} de ${ride.seats_total}`} />
        <Info label="Contribuição sugerida" value={ride.suggested_contribution > 0 ? formatBRL(ride.suggested_contribution) : 'Sem contribuição'} />
        <Muted>O vaijunto não processa pagamentos. Combine a contribuição direto com o motorista.</Muted>
      </View>

      {isDriver && (
        <View style={[cardStyle, { gap: 10 }]}>
          <Text style={styles.section}>Passageiros ({passengers.length})</Text>
          {passengers.length === 0 ? (
            <Muted>Ninguém reservou ainda.</Muted>
          ) : (
            passengers.map((p) => <Text key={p.id} style={styles.passenger}>{p.passenger?.display_name ?? 'Passageiro'}</Text>)
          )}
        </View>
      )}

      <ErrorBanner message={actionError} />

      {canReserve && (
        <Button
          title="Reservar vaga"
          loading={busy}
          onPress={() => run(() => reserveSeat(ride.id), 'Não foi possível reservar a vaga.')}
        />
      )}

      {booking && (
        <View style={{ gap: 12 }}>
          <StatusBadge label="Você tem uma vaga nesta viagem" tone="ok" />
          <Button title="Falar com o motorista no WhatsApp" onPress={openWhatsapp} />
          {open && (
            <Button
              title="Cancelar minha reserva"
              variant="danger"
              loading={busy}
              onPress={() => confirm('Cancelar reserva?', 'A vaga volta a ficar disponível para outras pessoas.', 'Cancelar reserva', () => run(() => cancelBooking(booking.id), 'Não foi possível cancelar a reserva.'))}
            />
          )}
        </View>
      )}

      {!isDriver && !booking && open && ride.seats_available === 0 && <Muted>Esta viagem está lotada.</Muted>}

      {isDriver && open && (
        <Button
          title="Cancelar viagem"
          variant="danger"
          loading={busy}
          onPress={() => confirm('Cancelar viagem?', 'Ninguém mais poderá reservar vagas nesta viagem.', 'Cancelar viagem', () => run(() => cancelRide(ride.id), 'Não foi possível cancelar a viagem.'))}
        />
      )}
    </ScrollView>
  );
}

function Stop({ kind, title, neighborhood, city, point }: { kind: 'origin' | 'destination'; title: string; neighborhood: string; city: string; point: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={[styles.dot, kind === 'origin' ? { backgroundColor: colors.primary } : { borderWidth: 3, borderColor: colors.primary, backgroundColor: colors.surface }]} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.muted}>{title}</Text>
        <Text style={styles.place}>{neighborhood}, {city}</Text>
        <Text style={styles.muted}>{point}</Text>
      </View>
    </View>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={[styles.infoValue]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  time: { fontSize: 44, fontWeight: '800', color: colors.ink, letterSpacing: -1.5 },
  muted: { fontSize: 14, color: colors.muted },
  place: { fontSize: 17, fontWeight: '700', color: colors.ink },
  section: { fontSize: 16, fontWeight: '800', color: colors.ink },
  passenger: { fontSize: 15, color: colors.ink },
  infoValue: { fontSize: 14, fontWeight: '700', color: colors.ink, flexShrink: 1, textAlign: 'right' },
  dot: { width: 14, height: 14, borderRadius: 7, marginTop: 4 },
});
