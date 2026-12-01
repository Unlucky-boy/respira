import { ClassificadorDeEscala } from '../../src/triagem/dominio/classificador-de-escala';
import {
  MENSAGEM_DA_FAIXA_EM_CRISE,
  mensagemDaFaixa,
  PRIORIDADE_DE_CRISE,
  ProximoPassoPolicy,
} from '../../src/triagem/dominio/proximo-passo';
import { GAD7, itensComEscore, PHQ9 } from './escalas-de-teste';

describe('ProximoPassoPolicy', () => {
  const policy = new ProximoPassoPolicy();
  const classificador = new ClassificadorDeEscala();
  const resultados = (phq: number, gad: number) => [
    classificador.classificar(PHQ9, itensComEscore(9, phq)),
    classificador.classificar(GAD7, itensComEscore(7, gad)),
  ];

  it('crise vai sempre para o topo, independentemente das faixas', () => {
    const passo = policy.decidir(resultados(0, 0), true);
    expect(passo).toMatchObject({ tipo: 'CRISE', prioridade: PRIORIDADE_DE_CRISE });
    expect(passo.mensagem).toContain('188');
  });

  it('faixas que não encaminham levam a autocuidado, sem entrar na fila', () => {
    expect(policy.decidir(resultados(9, 9), false)).toMatchObject({
      tipo: 'AUTOCUIDADO',
      prioridade: null,
    });
  });

  it('usa o maior nível entre as escalas para a prioridade', () => {
    const moderado = policy.decidir(resultados(10, 0), false);
    const grave = policy.decidir(resultados(10, 15), false);
    expect(moderado.tipo).toBe('FILA_DE_ATENDIMENTO');
    expect(grave.prioridade).toBeGreaterThan(moderado.prioridade ?? 0);
  });

  it('nenhuma prioridade fora de crise alcança a de crise', () => {
    expect(policy.decidir(resultados(27, 21), false).prioridade).toBeLessThan(PRIORIDADE_DE_CRISE);
  });

  it('em crise, a mensagem da faixa não tranquiliza ("poucos sintomas")', () => {
    const [phq] = resultados(2, 0);
    expect(phq.faixa).toBe('MINIMO');
    expect(mensagemDaFaixa(phq, true)).toBe(MENSAGEM_DA_FAIXA_EM_CRISE);
    expect(mensagemDaFaixa(phq, false)).toBe(phq.mensagem);
  });
});
