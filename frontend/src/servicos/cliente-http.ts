/**
 * Único ponto do frontend que faz requisições HTTP. A URL da API vem de
 * VITE_API_URL (variável de ambiente na Vercel), nunca fixa no código.
 */
const URL_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export class ErroDaApi extends Error {
  constructor(
    readonly codigo: string,
    mensagem: string,
    readonly status: number,
  ) {
    super(mensagem);
  }
}

interface Opcoes {
  metodo?: 'GET' | 'POST';
  corpo?: unknown;
  /** Status de erro que ainda trazem um corpo útil (ex.: 503 do /health). */
  aceitarStatus?: number[];
}

let tokenAtual: string | null = null;
let aoExpirar: () => void = () => {};

export function definirToken(token: string | null): void {
  tokenAtual = token;
}

export function definirAoExpirar(callback: () => void): void {
  aoExpirar = callback;
}

function montarCabecalhos(temCorpo: boolean): HeadersInit {
  const cabecalhos: Record<string, string> = {};
  if (temCorpo) cabecalhos['Content-Type'] = 'application/json';
  if (tokenAtual) cabecalhos.Authorization = `Bearer ${tokenAtual}`;
  return cabecalhos;
}

async function enviar(caminho: string, opcoes: Opcoes): Promise<Response> {
  try {
    return await fetch(`${URL_BASE}${caminho}`, {
      method: opcoes.metodo ?? 'GET',
      headers: montarCabecalhos(opcoes.corpo !== undefined),
      body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
    });
  } catch {
    throw new ErroDaApi(
      'SEM_CONEXAO',
      'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.',
      0,
    );
  }
}

interface CorpoDeErro {
  erro?: string;
  mensagem?: string;
}

function erroDaResposta(corpo: CorpoDeErro | null, status: number): ErroDaApi {
  const codigo = corpo?.erro ?? 'ERRO_HTTP';
  const mensagem = corpo?.mensagem ?? `O servidor respondeu com erro ${status}.`;
  return new ErroDaApi(codigo, mensagem, status);
}

export async function requisitar<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const resposta = await enviar(caminho, opcoes);
  const corpo = await resposta.json().catch(() => null);
  if (resposta.ok || opcoes.aceitarStatus?.includes(resposta.status)) return corpo as T;
  if (resposta.status === 401 && tokenAtual) aoExpirar();
  throw erroDaResposta(corpo, resposta.status);
}
