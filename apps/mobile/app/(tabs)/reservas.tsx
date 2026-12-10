import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import { RideCard } from '../../src/components/RideCard';
import { EmptyState, ErrorState, Loading } from '../../src/components/ui';
import { colors } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { listMyBookings } from '../../src/features/bookings/api';
import { errorMessage } from '../../src/utils/format';

type Item = Awaited<ReturnType<typeof listMyBookings>>[number];

export default function Reservas() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      setItems(await listMyBookings(user.id));
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível carregar suas reservas.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={() => { setLoading(true); load(); }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={items.filter((b) => b.ride)}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        ListEmptyComponent={
          <EmptyState title="Você ainda não reservou nenhuma vaga" message="Procure uma carona na aba Caronas e reserve seu assento." />
        }
        renderItem={({ item }) => (
          <RideCard
            ride={item.ride!}
            onPress={() => router.push(`/ride/${item.ride!.id}`)}
            footer={item.status === 'cancelled' ? 'Reserva cancelada' : 'Reserva confirmada'}
          />
        )}
      />
    </View>
  );
}
