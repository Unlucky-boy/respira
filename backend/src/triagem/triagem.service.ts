import { Injectable } from '@nestjs/common';
import { AuditLogger } from '../auditoria/audit-logger';
import { BancoDeDados, Executor } from '../compartilhado/banco/banco-de-dados';
import { RespostaInvalidaError } from '../compartilhado/erros-de-dominio';
import { ConsentimentoService } from '../consentimento/consentimento.service';
import { CriseService } from '../crise/crise.service';
import { EncaminhamentoService } from '../encaminhamento/encaminhamento.service';
import { ClassificadorDeEscala } from './dominio/classificador-de-escala';
import { CrisePolicy } from './dominio/crise-policy';
import { Escala, ResultadoDaEscala } from './dominio/escala';
import { mensagemDaFaixa, ProximoPasso, ProximoPassoPolicy } from './dominio/proximo-passo';
import { EscalaRepository } from './escala.repository';
import { RespostaDeEscalaDto } from './triagem.dto';
import { TriagemAnterior, TriagemRepository } from './triagem.repository';

export const AVISO_DE_NAO_DIAGNOSTICO =
  'Este resultado é uma triagem, não um diagnóstico. Só um profissional de saúde pode fazer uma avaliação clínica.';

export interface ResultadoDaTriagem {
  sessaoId: string;
  enviadaEm: string;
  resultados: Omit<ResultadoDaEscala, 'itens' | 'escalaId' | 'encaminhar' | 'nivel'>[];
  proximoPasso: Omit<ProximoPasso, 'prioridade'>;
  aviso: string;
}

interface Avaliacao {
  resultados: ResultadoDaEscala[];
  crise: boolean;
  proximoPasso: ProximoPasso;
}

/** TriagemService do C4 nível 3: orquestra e abre a transação única (ADR-001, ADR-002). */
@Injectable()
export class TriagemService {
  private readonly classificador = new ClassificadorDeEscala();
  private readonly crisePolicy = new CrisePolicy();
  private readonly proximoPassoPolicy = new ProximoPassoPolicy();

  constructor(
    private readonly banco: BancoDeDados,
    private readonly escalas: EscalaRepository,
    private readonly triagens: TriagemRepository,
    private readonly consentimento: ConsentimentoService,
    private readonly encaminhamento: EncaminhamentoService,
    private readonly crise: CriseService,
    private readonly auditoria: AuditLogger,
  ) {}

  buscarEscalasVigentes(): Promise<Escala[]> {
    return this.escalas.buscarVigentes(this.banco.executor);
  }

  listarHistorico(usuarioId: string): Promise<TriagemAnterior[]> {
    return this.triagens.listarDoEstudante(this.banco.executor, usuarioId);
  }

  async registrar(
    usuarioId: string,
    respostas: RespostaDeEscalaDto[],
  ): Promise<ResultadoDaTriagem> {
    return this.banco.emTransacao(async (tx) => {
      await this.consentimento.garantirAtivo(tx, usuarioId);
      const avaliacao = this.avaliar(await this.escalas.buscarVigentes(tx), respostas);
      const sessao = await this.triagens.criarSessao(tx, usuarioId);
      await this.persistir(tx, sessao.id, avaliacao);
      await this.auditoria.registrar(tx, {
        atorId: usuarioId,
        acao: 'TRIAGEM_ENVIADA',
        entidade: 'sessao_triagem',
        entidadeId: sessao.id,
        detalhes: { crise: avaliacao.crise, proximoPasso: avaliacao.proximoPasso.tipo },
      });
      return this.montarResposta(sessao, avaliacao);
    });
  }

  private avaliar(escalas: Escala[], respostas: RespostaDeEscalaDto[]): Avaliacao {
    this.exigirUmaRespostaPorEscala(escalas, respostas);
    const porCodigo = new Map(respostas.map((r) => [r.escala, r.itens]));
    const resultados = escalas.map((e) =>
      this.classificador.classificar(e, porCodigo.get(e.codigo) ?? []),
    );
    const crise = escalas.some((e) =>
      this.crisePolicy.indicaRisco(e, porCodigo.get(e.codigo) ?? []),
    );
    return { resultados, crise, proximoPasso: this.proximoPassoPolicy.decidir(resultados, crise) };
  }

  private exigirUmaRespostaPorEscala(escalas: Escala[], respostas: RespostaDeEscalaDto[]): void {
    const esperadas = escalas.map((e) => e.codigo).sort();
    const recebidas = respostas.map((r) => r.escala).sort();
    if (esperadas.join('|') !== recebidas.join('|')) {
      throw new RespostaInvalidaError(
        `Envie exatamente uma resposta para cada escala vigente: ${esperadas.join(', ')}.`,
      );
    }
  }

  private async persistir(tx: Executor, sessaoId: string, avaliacao: Avaliacao): Promise<void> {
    for (const resultado of avaliacao.resultados) {
      await this.triagens.gravarResultado(tx, sessaoId, resultado);
    }
    await this.encaminhamento.encaminhar(tx, sessaoId, avaliacao.proximoPasso);
    if (avaliacao.crise) await this.crise.abrirAlerta(tx, sessaoId);
  }

  private montarResposta(
    sessao: { id: string; enviadaEm: string },
    a: Avaliacao,
  ): ResultadoDaTriagem {
    return {
      sessaoId: sessao.id,
      enviadaEm: sessao.enviadaEm,
      resultados: a.resultados.map((r) => ({
        codigo: r.codigo,
        versaoEscala: r.versaoEscala,
        escore: r.escore,
        faixa: r.faixa,
        rotulo: r.rotulo,
        mensagem: mensagemDaFaixa(r, a.crise),
      })),
      proximoPasso: { tipo: a.proximoPasso.tipo, mensagem: a.proximoPasso.mensagem },
      aviso: AVISO_DE_NAO_DIAGNOSTICO,
    };
  }
}
