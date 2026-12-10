import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, View } from 'react-native';
import { RideCard } from '../../src/components/RideCard';
import { Button, EmptyState, ErrorState, Loading } from '../../src/components/ui';
import { colors } from '../../src/constants/theme';
import { useAuth } from '../../src/features/auth/AuthContext';
import { listMyRides } from '../../src/features/rides/api';
import type { Ride } from '../../src/types/types';
import { errorMessage } from '../../src/utils/format';

export default function MinhasViagens() {
  const router = useRouter();
  const { user } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setError(null);
      setRides(await listMyRides(user.id));
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível carregar suas viagens.'));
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
        data={rides}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, gap: 14 }}
        ListEmptyComponent={
          <EmptyState
            title="Você ainda não publicou viagens"
            message="Publique uma viagem para oferecer vagas a quem faz o mesmo trajeto."
            action={<Button title="Publicar viagem" onPress={() => router.push('/publicar')} />}
          />
        }
        renderItem={({ item }) => (
          <RideCard
            ride={item}
            showStatus
            onPress={() => router.push(`/ride/${item.id}`)}
            footer={`${item.seats_total - item.seats_available} de ${item.seats_total} vagas reservadas`}
          />
        )}
      />
    </View>
  );
}
