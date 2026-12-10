import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { RideCard } from '../../src/components/RideCard';
import { Button, Chip, ChipRow, EmptyState, ErrorState, Field, Loading, Muted } from '../../src/components/ui';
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
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  // Ignora respostas antigas quando o usuário muda o filtro ou a página rapidamente.
  const requestId = useRef(0);

  const dateInvalid = dateText.length === 10 && !parseDateBR(dateText);

  // Espera o usuário parar de digitar antes de consultar.
  useEffect(() => {
    const t = setTimeout(() => {
      setApplied({ shift, origin, destination, date: parseDateBR(dateText) });
    }, 350);
    return () => clearTimeout(t);
  }, [shift, origin, destination, dateText]);

  const fetchPage = useCallback(
    async (pageToLoad: number) => {
      const id = ++requestId.current;
      try {
        const result = await listOpenRides(applied, pageToLoad);
        if (id !== requestId.current) return;
        setRides((prev) =>
          pageToLoad === 0 ? result.rides : [...prev, ...result.rides.filter((r) => !prev.some((p) => p.id === r.id))],
        );
        setPage(pageToLoad);
        setHasMore(result.hasMore);
        setError(null);
        setMoreError(null);
      } catch (e) {
        if (id !== requestId.current) return;
        if (pageToLoad === 0) setError(errorMessage(e, 'Não foi possível consultar as caronas.'));
        else setMoreError(errorMessage(e, 'Não foi possível carregar mais caronas.'));
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [applied],
  );

  // Recarrega a primeira página ao voltar para a aba (por exemplo, depois de reservar) e quando o filtro muda.
  useFocusEffect(
    useCallback(() => {
      fetchPage(0);
    }, [fetchPage]),
  );

  function loadMore() {
    if (!hasMore || loading || loadingMore || refreshing || error || moreError) return;
    setLoadingMore(true);
    fetchPage(page + 1);
  }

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
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator color={colors.primary} style={{ paddingVertical: 16 }} />
          ) : moreError ? (
            <View style={{ gap: 8, paddingVertical: 8 }}>
              <Muted>{moreError}</Muted>
              <Button title="Tentar de novo" variant="secondary" onPress={() => { setMoreError(null); setLoadingMore(true); fetchPage(page + 1); }} />
            </View>
          ) : undefined
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchPage(0); }} tintColor={colors.primary} />}
        renderItem={({ item }) => <RideCard ride={item} onPress={() => router.push(`/ride/${item.id}`)} />}
        ListEmptyComponent={
          loading ? (
            <Loading />
          ) : error ? (
            <ErrorState message={error} onRetry={() => { setLoading(true); fetchPage(0); }} />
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
