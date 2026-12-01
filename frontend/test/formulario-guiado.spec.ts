import { montarEnvio, montarPerguntas } from '../src/hooks/useFormularioGuiado';
import { ESCALAS } from './dados';

describe('formulário guiado', () => {
  it('apresenta as 16 perguntas em sequência, marcando o início de cada escala', () => {
    const perguntas = montarPerguntas(ESCALAS);
    expect(perguntas).toHaveLength(16);
    expect(perguntas.filter((p) => p.primeiraDaEscala).map((p) => p.escala.codigo)).toEqual([
      'PHQ-9',
      'GAD-7',
    ]);
  });

  it('monta o corpo do POST /triagens na ordem dos itens de cada escala', () => {
    const respostas: Record<string, number> = {};
    ESCALAS.forEach((e) => e.itens.forEach((_, i) => (respostas[`${e.codigo}:${i}`] = i % 4)));
    const envio = montarEnvio(ESCALAS, respostas);
    expect(envio[0]).toEqual({ escala: 'PHQ-9', itens: [0, 1, 2, 3, 0, 1, 2, 3, 0] });
    expect(envio[1].itens).toHaveLength(7);
  });
});
