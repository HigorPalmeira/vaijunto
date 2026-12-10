const pad = (n: number) => String(n).padStart(2, '0');
const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/**
 * Fuso da aplicação: America/Bahia (UTC-3, sem horário de verão desde 2019).
 * Todas as datas exibidas, digitadas e filtradas usam esse fuso, independentemente
 * do fuso configurado no aparelho. No banco os horários ficam em timestamptz (UTC).
 */
const BAHIA_OFFSET_HOURS = -3;
const BAHIA_OFFSET = '-03:00';

// "Relógio de parede" de Bahia: lemos os campos com os getters UTC.
function bahiaParts(iso: string | Date) {
  const d = new Date(iso);
  const w = new Date(d.getTime() + BAHIA_OFFSET_HOURS * 3600 * 1000);
  return {
    year: w.getUTCFullYear(),
    month: w.getUTCMonth(),
    day: w.getUTCDate(),
    weekday: w.getUTCDay(),
    hours: w.getUTCHours(),
    minutes: w.getUTCMinutes(),
  };
}

// Instante (Date) correspondente a um horário de parede em Bahia.
function fromBahia(year: number, month: number, day: number, hours = 0, minutes = 0, seconds = 0, ms = 0) {
  const iso = `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}T${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${String(ms).padStart(3, '0')}${BAHIA_OFFSET}`;
  return new Date(iso);
}

export function formatTime(iso: string) {
  const p = bahiaParts(iso);
  return `${pad(p.hours)}:${pad(p.minutes)}`;
}

export function formatDay(iso: string) {
  const p = bahiaParts(iso);
  return `${WEEKDAYS[p.weekday]}, ${p.day} ${MONTHS[p.month]}`;
}

export function formatBRL(value: number) {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

// "12122026" -> "12/12/2026"
export function maskDate(text: string) {
  const d = text.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

// "0530" -> "05:30"
export function maskTime(text: string) {
  const d = text.replace(/\D/g, '').slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}:${d.slice(2)}`;
}

// (71) 99999-9999
export function maskPhone(text: string) {
  const d = text.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** "DD/MM/AAAA" -> início desse dia (00:00) no fuso de Bahia, ou null se a data não existe. */
export function parseDateBR(text: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (year < 1900 || year > 2100) return null;
  const d = fromBahia(year, month, day);
  const p = bahiaParts(d);
  const valid = p.year === year && p.month === month - 1 && p.day === day;
  return valid ? d : null;
}

/** Data (DD/MM/AAAA) + horário (HH:MM), interpretados no fuso de Bahia. */
export function parseDateTimeBR(dateText: string, timeText: string): Date | null {
  const date = parseDateBR(dateText);
  const t = /^(\d{2}):(\d{2})$/.exec(timeText);
  if (!date || !t) return null;
  const [h, min] = [Number(t[1]), Number(t[2])];
  if (h > 23 || min > 59) return null;
  const p = bahiaParts(date);
  return fromBahia(p.year, p.month + 1, p.day, h, min);
}

// 00:00:00.000 do dia (em Bahia) em que cai o instante informado.
export function startOfDay(d: Date) {
  const p = bahiaParts(d);
  return fromBahia(p.year, p.month + 1, p.day, 0, 0, 0, 0);
}

// 23:59:59.999 do dia (em Bahia) em que cai o instante informado.
export function endOfDay(d: Date) {
  const p = bahiaParts(d);
  return fromBahia(p.year, p.month + 1, p.day, 23, 59, 59, 999);
}

// "12,50" ou "12.50" -> 12.5
export function parseMoney(text: string): number | null {
  const n = Number(text.trim().replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function whatsappUrl(phone: string, message?: string) {
  let digits = phone.replace(/\D/g, '');
  if (digits.length <= 11) digits = `55${digits}`;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${text}`;
}

export function errorMessage(e: unknown, fallback = 'Algo deu errado. Tente novamente.') {
  if (e instanceof Error && e.message) return e.message;
  if (typeof e === 'object' && e && 'message' in e && typeof (e as { message: unknown }).message === 'string') {
    return (e as { message: string }).message;
  }
  return fallback;
}
