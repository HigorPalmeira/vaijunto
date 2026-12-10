import type { Shift } from '../types/types';

export const colors = {
  ink: '#14232B',
  muted: '#5B6D75',
  line: '#D8E1E3',
  bg: '#F1F5F5',
  surface: '#FFFFFF',
  primary: '#0A6C74',
  primaryDark: '#07505A',
  primarySoft: '#DCEFF0',
  danger: '#B3342B',
  dangerSoft: '#F8E3E1',
  ok: '#2E7D4F',
  okSoft: '#E0F1E6',
};

export const radius = { sm: 8, md: 12, lg: 16 };

// Cor do turno: amanhecer, tarde, noite.
export const shiftStyle: Record<Shift, { bg: string; fg: string; label: string }> = {
  '06h': { bg: '#FFF1CC', fg: '#7A5200', label: 'Turno 06h' },
  '14h': { bg: '#FFE0CC', fg: '#8A3B00', label: 'Turno 14h' },
  '22h': { bg: '#DCE3F5', fg: '#2A3A7A', label: 'Turno 22h' },
};

export const SHIFTS: Shift[] = ['06h', '14h', '22h'];

// Região do MVP.
export const CITIES = ['Camaçari', "Dias d'Ávila", 'Simões Filho'];
