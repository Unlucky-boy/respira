import { useMemo, useState } from 'react';
import type { Escala, RespostaDeEscala } from '../servicos/tipos';

export interface Pergunta {
  escala: Escala;
  indice: number;
  texto: string;
  primeiraDaEscala: boolean;
}

/** Achata as escalas em uma sequência de perguntas, uma por tela. */
export function montarPerguntas(escalas: Escala[]): Pergunta[] {
  return escalas.flatMap((escala) =>
    escala.itens.map((texto, indice) => ({
      escala,
      indice,
      texto,
      primeiraDaEscala: indice === 0,
    })),
  );
}

export function montarEnvio(
  escalas: Escala[],
  respostas: Record<string, number>,
): RespostaDeEscala[] {
  return escalas.map((escala) => ({
    escala: escala.codigo,
    itens: escala.itens.map((_, indice) => respostas[`${escala.codigo}:${indice}`]),
  }));
}

/** Estado do formulário guiado (US-03): posição, respostas e progresso. */
export function useFormularioGuiado(escalas: Escala[]) {
  const perguntas = useMemo(() => montarPerguntas(escalas), [escalas]);
  const [posicao, setPosicao] = useState(0);
  const [respostas, setRespostas] = useState<Record<string, number>>({});

  const atual = perguntas[posicao];
  const chave = (p: Pergunta) => `${p.escala.codigo}:${p.indice}`;
  const respondidas = perguntas.filter((p) => respostas[chave(p)] !== undefined).length;

  return {
    atual,
    posicao,
    total: perguntas.length,
    valorAtual: atual ? respostas[chave(atual)] : undefined,
    progresso: perguntas.length ? respondidas / perguntas.length : 0,
    ultima: posicao === perguntas.length - 1,
    completo: respondidas === perguntas.length,
    responder: (valor: number) => setRespostas((r) => ({ ...r, [chave(atual)]: valor })),
    avancar: () => setPosicao((p) => Math.min(p + 1, perguntas.length - 1)),
    voltar: () => setPosicao((p) => Math.max(p - 1, 0)),
    envio: () => montarEnvio(escalas, respostas),
  };
}
