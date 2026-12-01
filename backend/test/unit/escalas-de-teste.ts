import { Escala } from '../../src/triagem/dominio/escala';

const OPCOES = [0, 1, 2, 3].map((valor) => ({ valor, rotulo: `opção ${valor}` }));

/** Espelha as faixas da migration 002 (PHQ-9 v1). */
export const PHQ9: Escala = {
  id: 'phq9-v1',
  codigo: 'PHQ-9',
  versao: 1,
  nome: 'PHQ-9',
  instrucao: '',
  itens: Array.from({ length: 9 }, (_, i) => `item ${i + 1}`),
  opcoes: OPCOES,
  faixas: [
    {
      min: 0,
      max: 4,
      faixa: 'MINIMO',
      rotulo: 'Mínimo',
      nivel: 0,
      encaminhar: false,
      mensagem: 'm',
    },
    { min: 5, max: 9, faixa: 'LEVE', rotulo: 'Leve', nivel: 1, encaminhar: false, mensagem: 'l' },
    {
      min: 10,
      max: 14,
      faixa: 'MODERADO',
      rotulo: 'Moderado',
      nivel: 2,
      encaminhar: true,
      mensagem: 'mo',
    },
    {
      min: 15,
      max: 19,
      faixa: 'MODERADAMENTE_GRAVE',
      rotulo: 'Mod. grave',
      nivel: 3,
      encaminhar: true,
      mensagem: 'mg',
    },
    {
      min: 20,
      max: 27,
      faixa: 'GRAVE',
      rotulo: 'Grave',
      nivel: 4,
      encaminhar: true,
      mensagem: 'g',
    },
  ],
  itemRisco: 9,
  limiarRisco: 1,
};

export const GAD7: Escala = {
  ...PHQ9,
  id: 'gad7-v1',
  codigo: 'GAD-7',
  itens: Array.from({ length: 7 }, (_, i) => `item ${i + 1}`),
  faixas: [
    {
      min: 0,
      max: 4,
      faixa: 'MINIMO',
      rotulo: 'Mínimo',
      nivel: 0,
      encaminhar: false,
      mensagem: 'm',
    },
    { min: 5, max: 9, faixa: 'LEVE', rotulo: 'Leve', nivel: 1, encaminhar: false, mensagem: 'l' },
    {
      min: 10,
      max: 14,
      faixa: 'MODERADO',
      rotulo: 'Moderado',
      nivel: 2,
      encaminhar: true,
      mensagem: 'mo',
    },
    {
      min: 15,
      max: 21,
      faixa: 'GRAVE',
      rotulo: 'Grave',
      nivel: 4,
      encaminhar: true,
      mensagem: 'g',
    },
  ],
  itemRisco: null,
  limiarRisco: null,
};

/** Monta respostas que somam `escore`, preenchendo da esquerda e deixando o item 9 em 0. */
export function itensComEscore(quantidade: number, escore: number, ultimoItem = 0): number[] {
  const itens = new Array(quantidade).fill(0);
  let restante = escore;
  for (let i = 0; i < quantidade - 1 && restante > 0; i++) {
    itens[i] = Math.min(3, restante);
    restante -= itens[i];
  }
  itens[quantidade - 1] = ultimoItem;
  return itens;
}
