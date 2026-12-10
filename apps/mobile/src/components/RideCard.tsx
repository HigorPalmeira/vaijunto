import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import type { Ride } from '../types/types';
import { formatBRL, formatDay, formatTime } from '../utils/format';
import { cardStyle, ShiftBadge, StatusBadge } from './ui';

const statusLabel = { awaiting: 'Aberta', completed: 'Concluída', cancelled: 'Cancelada' } as const;
const statusTone = { awaiting: 'ok', completed: 'neutral', cancelled: 'danger' } as const;

export function RideCard({
  ride,
  onPress,
  showStatus,
  footer,
}: {
  ride: Ride;
  onPress: () => void;
  showStatus?: boolean;
  footer?: string;
}) {
  const seatsText = ride.seats_available === 1 ? '1 vaga' : `${ride.seats_available} vagas`;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [cardStyle, { gap: 14, opacity: pressed ? 0.9 : 1 }]}>
      <View style={styles.top}>
        <View>
          <Text style={styles.time}>{formatTime(ride.departure_at)}</Text>
          <Text style={styles.day}>{formatDay(ride.departure_at)}</Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <ShiftBadge shift={ride.shift} />
          {showStatus ? <StatusBadge label={statusLabel[ride.status]} tone={statusTone[ride.status]} /> : null}
        </View>
      </View>

      <View style={styles.route}>
        <View style={styles.rail}>
          <View style={styles.dotFilled} />
          <View style={styles.line} />
          <View style={styles.dotRing} />
        </View>
        <View style={{ flex: 1, gap: 12 }}>
          <View>
            <Text style={styles.place}>{ride.origin_neighborhood}</Text>
            <Text style={styles.city}>{ride.origin_city}</Text>
          </View>
          <View>
            <Text style={styles.place}>{ride.destination_neighborhood}</Text>
            <Text style={styles.city}>{ride.destination_city}</Text>
          </View>
        </View>
      </View>

      <View style={styles.bottom}>
        <Text style={styles.seats}>{seatsText}</Text>
        <Text style={styles.price}>
          {ride.suggested_contribution > 0 ? `${formatBRL(ride.suggested_contribution)} sugerido` : 'Sem contribuição'}
        </Text>
      </View>
      {footer ? <Text style={styles.footer}>{footer}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  time: { fontSize: 34, fontWeight: '800', color: colors.ink, letterSpacing: -1 },
  day: { fontSize: 14, color: colors.muted, marginTop: -2 },
  route: { flexDirection: 'row', gap: 12 },
  rail: { alignItems: 'center', paddingTop: 5, paddingBottom: 5 },
  dotFilled: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  dotRing: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, borderColor: colors.primary, backgroundColor: colors.surface },
  line: { flex: 1, width: 2, backgroundColor: colors.line, marginVertical: 2 },
  place: { fontSize: 16, fontWeight: '700', color: colors.ink },
  city: { fontSize: 13, color: colors.muted },
  bottom: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  seats: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  price: { fontSize: 14, color: colors.muted },
  footer: { fontSize: 13, color: colors.muted },
});
