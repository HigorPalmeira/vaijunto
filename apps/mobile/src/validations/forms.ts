import { parseDateTimeBR, parseMoney } from '../utils/format';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string) {
  return EMAIL.test(email.trim()) ? null : 'Informe um e-mail válido.';
}

export function validatePassword(password: string) {
  return password.length >= 6 ? null : 'A senha precisa ter pelo menos 6 caracteres.';
}

export function validateName(name: string) {
  return name.trim().length >= 2 ? null : 'Informe seu nome.';
}

export function validatePhone(phone: string) {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10 || digits.length === 11 ? null : 'Informe o WhatsApp com DDD, ex.: (71) 99999-9999.';
}

export function validatePlate(plate: string) {
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate.trim().toUpperCase().replace('-', ''))
    ? null
    : 'Placa inválida. Use ABC1D23 ou ABC1234.';
}

export interface RideFormValues {
  originCity: string;
  originNeighborhood: string;
  originPoint: string;
  destinationCity: string;
  destinationNeighborhood: string;
  destinationPoint: string;
  date: string;
  time: string;
  seats: number;
  contribution: string;
}

export function validateRideForm(v: RideFormValues, capacity: number): string | null {
  if (!v.originCity || !v.destinationCity) return 'Escolha a cidade de origem e a de destino.';
  if (v.originNeighborhood.trim().length < 2 || v.destinationNeighborhood.trim().length < 2) {
    return 'Informe o bairro de origem e o de destino.';
  }
  if (v.originPoint.trim().length < 3 || v.destinationPoint.trim().length < 3) {
    return 'Informe os pontos de encontro e de chegada (locais públicos).';
  }
  const when = parseDateTimeBR(v.date, v.time);
  if (!when) return 'Informe data (DD/MM/AAAA) e horário (HH:MM) válidos.';
  if (when.getTime() <= Date.now()) return 'A saída precisa ser no futuro.';
  if (v.seats < 1 || v.seats > capacity) return `As vagas devem ficar entre 1 e ${capacity}.`;
  if (parseMoney(v.contribution) === null) return 'Informe a contribuição sugerida (use 0 se não houver).';
  return null;
}

export interface VehicleFormValues {
  brand: string;
  model: string;
  color: string;
  year: string;
  plate: string;
  capacity: string;
}

export function validateVehicleForm(v: VehicleFormValues): string | null {
  if (v.brand.trim().length < 2 || v.model.trim().length < 1 || v.color.trim().length < 2) {
    return 'Preencha marca, modelo e cor do veículo.';
  }
  const year = Number(v.year);
  if (!Number.isInteger(year) || year < 1980 || year > new Date().getFullYear() + 1) {
    return 'Informe um ano de fabricação válido.';
  }
  const plateError = validatePlate(v.plate);
  if (plateError) return plateError;
  const capacity = Number(v.capacity);
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 7) {
    return 'A capacidade de passageiros deve ficar entre 1 e 7.';
  }
  return null;
}

export const normalizePlate = (plate: string) => plate.trim().toUpperCase().replace('-', '');
