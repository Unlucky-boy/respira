/** Tipos do contrato da API (docs/openapi.yaml). */
export type Papel = 'ESTUDANTE' | 'PSICOLOGIA';

export interface Usuario {
  id: string;
  idInstitucional: string;
  nome: string;
  email: string;
  papel: Papel;
  curso: string | null;
  periodo: number | null;
}

export interface StatusDeSaude {
  api: 'ok';
  banco: 'ok' | 'indisponivel';
  verificadoEm: string;
}

export interface Termo {
  versao: string;
  titulo: string;
  paragrafos: string[];
}

export interface Consentimento {
  id: string;
  versaoTermo: string;
  aceitoEm: string;
  revogadoEm: string | null;
}

export interface SituacaoDoConsentimento {
  ativo: boolean;
  consentimento: Consentimento | null;
  versaoVigente: string;
}

export interface Escala {
  id: string;
  codigo: string;
  nome: string;
  instrucao: string;
  itens: string[];
  opcoes: { valor: number; rotulo: string }[];
}

export interface RespostaDeEscala {
  escala: string;
  itens: number[];
}

export type TipoDeProximoPasso = 'CRISE' | 'FILA_DE_ATENDIMENTO' | 'AUTOCUIDADO';

export interface ResultadoDaTriagem {
  sessaoId: string;
  enviadaEm: string;
  resultados: { codigo: string; escore: number; faixa: string; rotulo: string; mensagem: string }[];
  proximoPasso: { tipo: TipoDeProximoPasso; mensagem: string };
  aviso: string;
}

export interface ResultadoResumido {
  escala: string;
  escore: number;
  faixa: string;
  rotulo: string;
}

export interface TriagemAnterior {
  sessaoId: string;
  enviadaEm: string;
  proximoPasso: TipoDeProximoPasso;
  resultados: ResultadoResumido[];
}

export interface CasoNaFila {
  id: string;
  prioridade: number;
  criadoEm: string;
  estudante: { nome: string; email: string; curso: string; periodo: number | null };
  resultados: ResultadoResumido[];
  alerta: { id: string; status: string; criadoEm: string; notificadoEm: string | null } | null;
}
