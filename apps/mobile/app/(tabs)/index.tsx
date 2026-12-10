import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { RideCard } from '../../src/components/RideCard';
import { Chip, ChipRow, EmptyState, ErrorState, Field, Loading } from '../../src/components/ui';
import { colors, SHIFTS } from '../../src/constants/theme';
import { listOpenRides, type RideFilters } from '../../src/features/rides/api';
import type { Ride, Shift } from '../../src/types/types';
import { errorMessage, maskDate, parseDateBR } from '../../src/utils/format';

export default function Caronas() {
  const router = useRouter();
  const [shift, setShift] = useState<Shift | null>(null);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [dateText, setDateText] = useState('');
  const [applied, setApplied] = useState<RideFilters>({ shift: null, origin: '', destination: '', date: null });

  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dateInvalid = dateText.length === 10 && !parseDateBR(dateText);

  // Espera o usuário parar de digitar antes de consultar.
  useEffect(() => {
    const t = setTimeout(() => {
      setApplied({ shift, origin, destination, date: parseDateBR(dateText) });
    }, 350);
    return () => clearTimeout(t);
  }, [shift, origin, destination, dateText]);

  const load = useCallback(async () => {
    try {
      setError(null);
      setRides(await listOpenRides(applied));
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível consultar as caronas.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [applied]);

  // Recarrega ao voltar para a aba (por exemplo, depois de reservar).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const hasFilters = !!(applied.shift || applied.origin || applied.destination || applied.date);

  const header = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      <ChipRow>
        <Chip label="Todos" selected={shift === null} onPress={() => setShift(null)} />
        {SHIFTS.map((s) => (
          <Chip key={s} label={`Turno ${s}`} selected={shift === s} onPress={() => setShift(s)} />
        ))}
      </ChipRow>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Saindo do bairro" value={origin} onChangeText={setOrigin} placeholder="Ex.: Gravatá" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Indo para" value={destination} onChangeText={setDestination} placeholder="Ex.: Polo" />
        </View>
      </View>
      <Field
        label="Data"
        value={dateText}
        onChangeText={(t) => setDateText(maskDate(t))}
        keyboardType="number-pad"
        placeholder="DD/MM/AAAA"
        hint={dateInvalid ? 'Data inválida.' : 'Deixe em branco para ver todas as datas.'}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={loading || error ? [] : rides}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
        renderItem={({ item }) => <RideCard ride={item} onPress={() => router.push(`/ride/${item.id}`)} />}
        ListEmptyComponent={
          loading ? (
            <Loading />
          ) : error ? (
            <ErrorState message={error} onRetry={() => { setLoading(true); load(); }} />
          ) : (
            <EmptyState
              title={hasFilters ? 'Nenhuma carona com esses filtros' : 'Nenhuma carona disponível'}
              message={hasFilters ? 'Tente outro turno, bairro ou data.' : 'Quando um motorista publicar uma viagem, ela aparece aqui.'}
            />
          )
        }
      />
    </View>
  );
}
