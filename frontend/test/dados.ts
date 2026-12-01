import type { CasoNaFila, Escala } from '../src/servicos/tipos';

const opcoes = ['Nenhuma vez', 'Vários dias', 'Mais da metade dos dias', 'Quase todos os dias'].map(
  (rotulo, valor) => ({ valor, rotulo }),
);

export const ESCALAS: Escala[] = [
  {
    id: '1',
    codigo: 'PHQ-9',
    nome: 'PHQ-9',
    instrucao: 'Nas últimas 2 semanas…',
    opcoes,
    itens: Array.from({ length: 9 }, (_, i) => `Pergunta PHQ ${i + 1}`),
  },
  {
    id: '2',
    codigo: 'GAD-7',
    nome: 'GAD-7',
    instrucao: 'Nas últimas 2 semanas…',
    opcoes,
    itens: Array.from({ length: 7 }, (_, i) => `Pergunta GAD ${i + 1}`),
  },
];

export const FILA: CasoNaFila[] = [
  {
    id: 'a',
    prioridade: 100,
    criadoEm: '2026-12-01T12:00:00Z',
    estudante: { nome: 'Carla Dias', email: 'c@x.br', curso: 'SI', periodo: 7 },
    resultados: [
      { escala: 'PHQ-9', escore: 18, faixa: 'MODERADAMENTE_GRAVE', rotulo: 'Moderadamente grave' },
    ],
    alerta: {
      id: 'al',
      status: 'NOTIFICADO',
      criadoEm: '2026-12-01T12:00:00Z',
      notificadoEm: '2026-12-01T12:00:05Z',
    },
  },
  {
    id: 'b',
    prioridade: 40,
    criadoEm: '2026-12-01T11:00:00Z',
    estudante: { nome: 'Bruno Costa', email: 'b@x.br', curso: 'SI', periodo: 3 },
    resultados: [{ escala: 'PHQ-9', escore: 11, faixa: 'MODERADO', rotulo: 'Moderado' }],
    alerta: null,
  },
];
