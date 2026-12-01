import { RespostaInvalidaError } from '../../compartilhado/erros-de-dominio';
import { Escala, FaixaDaEscala, ResultadoDaEscala } from './escala';

/**
 * Calcula escore e faixa pela versão vigente da escala (passo 3 do C4 nível 3).
 * Apenas aplica faixas de corte padronizadas: não interpreta nem diagnostica.
 */
export class ClassificadorDeEscala {
  classificar(escala: Escala, itens: number[]): ResultadoDaEscala {
    this.validarItens(escala, itens);
    const escore = itens.reduce((soma, valor) => soma + valor, 0);
    const faixa = this.localizarFaixa(escala, escore);
    return {
      escalaId: escala.id,
      codigo: escala.codigo,
      versaoEscala: escala.versao,
      itens,
      escore,
      faixa: faixa.faixa,
      rotulo: faixa.rotulo,
      nivel: faixa.nivel,
      encaminhar: faixa.encaminhar,
      mensagem: faixa.mensagem,
    };
  }

  private validarItens(escala: Escala, itens: number[]): void {
    if (itens.length !== escala.itens.length) {
      throw new RespostaInvalidaError(
        `${escala.codigo} tem ${escala.itens.length} itens; foram recebidas ${itens.length} respostas.`,
      );
    }
    const valoresAceitos = new Set(escala.opcoes.map((opcao) => opcao.valor));
    const posicaoInvalida = itens.findIndex((valor) => !valoresAceitos.has(valor));
    if (posicaoInvalida >= 0) {
      throw new RespostaInvalidaError(
        `Resposta inválida no item ${posicaoInvalida + 1} do ${escala.codigo}.`,
      );
    }
  }

  private localizarFaixa(escala: Escala, escore: number): FaixaDaEscala {
    const faixa = escala.faixas.find((f) => escore >= f.min && escore <= f.max);
    if (!faixa) {
      // Erro de configuração da escala, não do estudante: deve virar 500 e aparecer no log.
      throw new Error(
        `Escala ${escala.codigo} v${escala.versao} sem faixa para o escore ${escore}.`,
      );
    }
    return faixa;
  }
}
