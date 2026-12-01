import { RespostaInvalidaError } from '../../src/compartilhado/erros-de-dominio';
import { ClassificadorDeEscala } from '../../src/triagem/dominio/classificador-de-escala';
import { GAD7, itensComEscore, PHQ9 } from './escalas-de-teste';

describe('ClassificadorDeEscala', () => {
  const classificador = new ClassificadorDeEscala();

  // Fronteiras de cada faixa: o erro mais comum em pontos de corte é o "off by one".
  it.each([
    [0, 'MINIMO'],
    [4, 'MINIMO'],
    [5, 'LEVE'],
    [9, 'LEVE'],
    [10, 'MODERADO'],
    [14, 'MODERADO'],
    [15, 'MODERADAMENTE_GRAVE'],
    [19, 'MODERADAMENTE_GRAVE'],
    [20, 'GRAVE'],
    [24, 'GRAVE'],
  ])('PHQ-9 com escore %i fica na faixa %s', (escore, faixa) => {
    const resultado = classificador.classificar(PHQ9, itensComEscore(9, escore));
    expect(resultado.escore).toBe(escore);
    expect(resultado.faixa).toBe(faixa);
  });

  it('PHQ-9 com escore máximo (27) fica em GRAVE', () => {
    expect(classificador.classificar(PHQ9, new Array(9).fill(3)).faixa).toBe('GRAVE');
  });

  it.each([
    [4, 'MINIMO'],
    [9, 'LEVE'],
    [10, 'MODERADO'],
    [15, 'GRAVE'],
    [21, 'GRAVE'],
  ])('GAD-7 com escore %i fica na faixa %s', (escore, faixa) => {
    const itens = escore === 21 ? new Array(7).fill(3) : itensComEscore(7, escore);
    expect(classificador.classificar(GAD7, itens).faixa).toBe(faixa);
  });

  it('encaminha a partir de moderado (escore >= 10), coerente com o corte > 9 de Santos et al.', () => {
    expect(classificador.classificar(PHQ9, itensComEscore(9, 9)).encaminhar).toBe(false);
    expect(classificador.classificar(PHQ9, itensComEscore(9, 10)).encaminhar).toBe(true);
  });

  it('guarda a versão da escala que gerou a faixa', () => {
    expect(classificador.classificar(PHQ9, itensComEscore(9, 3)).versaoEscala).toBe(1);
  });

  it('recusa quantidade de itens diferente da escala', () => {
    expect(() => classificador.classificar(PHQ9, [0, 0, 0])).toThrow(RespostaInvalidaError);
  });

  it('recusa valor fora das opções e informa o item', () => {
    const itens = [0, 0, 0, 0, 4, 0, 0, 0, 0];
    expect(() => classificador.classificar(PHQ9, itens)).toThrow('item 5');
  });

  it('acusa erro de configuração quando nenhuma faixa cobre o escore', () => {
    const escalaQuebrada = { ...PHQ9, faixas: PHQ9.faixas.slice(0, 2) };
    expect(() => classificador.classificar(escalaQuebrada, new Array(9).fill(3))).toThrow(
      'sem faixa',
    );
  });
});
