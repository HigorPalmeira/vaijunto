import { CITIES } from '../constants/theme';

interface ViaCepResponse {
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean | string;
}

export interface CepResult {
  /** Bairro devolvido pelo ViaCEP (pode vir vazio em CEPs gerais de cidade). */
  neighborhood: string;
  /** Cidade da região do MVP correspondente ao CEP, ou null se for de fora da região. */
  city: string | null;
  /** Nome da cidade como veio do ViaCEP, para mensagens. */
  cityName: string;
}

const ACCENTS: Record<string, string> = {
  á: 'a', à: 'a', â: 'a', ã: 'a', é: 'e', ê: 'e', í: 'i', ó: 'o', ô: 'o', õ: 'o', ú: 'u', ç: 'c',
};

// "Dias d'Ávila" e "DIAS D’AVILA" viram a mesma coisa para comparação.
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[áàâãéêíóôõúç]/g, (c) => ACCENTS[c] ?? c)
    .replace(/['’`´]/g, '')
    .trim();

export function matchCity(name: string): string | null {
  const n = normalize(name);
  return CITIES.find((c) => normalize(c) === n) ?? null;
}

/**
 * Consulta o ViaCEP para ajudar a preencher bairro e cidade.
 * Só devolvemos bairro e cidade de propósito: o app não coleta endereço residencial.
 */
export async function lookupCep(value: string): Promise<CepResult> {
  const cep = value.replace(/\D/g, '');
  if (!/^\d{8}$/.test(cep)) throw new Error('Informe um CEP com 8 dígitos.');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error('O ViaCEP está indisponível agora. Preencha manualmente.');

    const data = (await response.json()) as ViaCepResponse;
    if (data.erro) throw new Error('CEP não encontrado. Preencha manualmente.');

    const cityName = data.localidade ?? '';
    return { neighborhood: (data.bairro ?? '').trim(), city: matchCity(cityName), cityName };
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      throw new Error('A consulta ao CEP demorou demais. Tente de novo ou preencha manualmente.');
    }
    if (e instanceof TypeError) throw new Error('Sem conexão para consultar o CEP. Preencha manualmente.');
    throw e instanceof Error ? e : new Error('Não foi possível consultar o CEP.');
  } finally {
    clearTimeout(timeout);
  }
}
