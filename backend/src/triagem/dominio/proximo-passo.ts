import { ResultadoDaEscala } from './escala';

export type TipoDeProximoPasso = 'CRISE' | 'FILA_DE_ATENDIMENTO' | 'AUTOCUIDADO';

export interface ProximoPasso {
  tipo: TipoDeProximoPasso;
  /** 1..100; null quando não há encaminhamento para a fila. */
  prioridade: number | null;
  mensagem: string;
}

export const PRIORIDADE_DE_CRISE = 100;
const PESO_POR_NIVEL = 20;

const MENSAGENS: Record<TipoDeProximoPasso, string> = {
  CRISE:
    'Uma das suas respostas indica que você pode estar passando por um momento difícil. A equipe de psicologia da universidade já foi avisada e vai procurar você pelo e-mail institucional. Se precisar conversar agora, ligue 188 (CVV, gratuito, 24 horas). Em emergência, ligue 192 (SAMU).',
  FILA_DE_ATENDIMENTO:
    'Você foi incluído(a) na fila da equipe de psicologia. O contato será feito pelo seu e-mail institucional, por ordem de prioridade.',
  AUTOCUIDADO:
    'Neste momento não há encaminhamento para a fila. Você pode refazer a triagem quando quiser e procurar a equipe de psicologia a qualquer momento.',
};

export const MENSAGEM_DA_FAIXA_EM_CRISE =
  'Pontuação registrada. Neste momento, a orientação acima é a mais importante.';

/**
 * Em crise, a mensagem da faixa não pode tranquilizar ("poucos sintomas") quem marcou o item
 * de risco: a orientação de crise prevalece sobre o texto de qualquer faixa.
 */
export function mensagemDaFaixa(resultado: ResultadoDaEscala, crise: boolean): string {
  return crise ? MENSAGEM_DA_FAIXA_EM_CRISE : resultado.mensagem;
}

/**
 * Passo 5 do C4 nível 3: define o próximo passo e a prioridade na fila.
 * Crise fica sempre no topo; abaixo dela, ordena pelo maior nível entre as escalas.
 */
export class ProximoPassoPolicy {
  decidir(resultados: ResultadoDaEscala[], crise: boolean): ProximoPasso {
    if (crise) return this.passo('CRISE', PRIORIDADE_DE_CRISE);
    const encaminhados = resultados.filter((resultado) => resultado.encaminhar);
    if (encaminhados.length === 0) return this.passo('AUTOCUIDADO', null);
    const maiorNivel = Math.max(...encaminhados.map((resultado) => resultado.nivel));
    return this.passo('FILA_DE_ATENDIMENTO', maiorNivel * PESO_POR_NIVEL);
  }

  private passo(tipo: TipoDeProximoPasso, prioridade: number | null): ProximoPasso {
    return { tipo, prioridade, mensagem: MENSAGENS[tipo] };
  }
}
