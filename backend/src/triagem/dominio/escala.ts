/** Escala vigente lida do banco (US-09: a regra clínica é dado versionado, não código). */
export interface FaixaDaEscala {
  min: number;
  max: number;
  faixa: string;
  rotulo: string;
  nivel: number;
  encaminhar: boolean;
  mensagem: string;
}

export interface OpcaoDeResposta {
  valor: number;
  rotulo: string;
}

export interface Escala {
  id: string;
  codigo: string;
  versao: number;
  nome: string;
  instrucao: string;
  itens: string[];
  opcoes: OpcaoDeResposta[];
  faixas: FaixaDaEscala[];
  /** Posição (base 1) do item que indica risco, ex.: item 9 do PHQ-9. */
  itemRisco: number | null;
  limiarRisco: number | null;
}

export interface ResultadoDaEscala {
  escalaId: string;
  codigo: string;
  versaoEscala: number;
  itens: number[];
  escore: number;
  faixa: string;
  rotulo: string;
  nivel: number;
  encaminhar: boolean;
  mensagem: string;
}
