import { Injectable } from '@nestjs/common';
import { AuditLogger } from '../auditoria/audit-logger';
import { BancoDeDados, Executor } from '../compartilhado/banco/banco-de-dados';
import {
  RecursoNaoEncontradoError,
  TransicaoInvalidaError,
} from '../compartilhado/erros-de-dominio';
import { CriseService } from '../crise/crise.service';
import { ProximoPasso } from '../triagem/dominio/proximo-passo';
import { CasoNaFila, EncaminhamentoRepository } from './encaminhamento.repository';

export interface ContatoRegistrado {
  encaminhamentoId: string;
  status: 'CONTATO_REALIZADO';
}

@Injectable()
export class EncaminhamentoService {
  constructor(
    private readonly banco: BancoDeDados,
    private readonly encaminhamentos: EncaminhamentoRepository,
    private readonly crise: CriseService,
    private readonly auditoria: AuditLogger,
  ) {}

  /** Passo 5 do C4 nível 3: entra na fila só quem tem prioridade (crise ou faixa que encaminha). */
  async encaminhar(tx: Executor, sessaoId: string, passo: ProximoPasso): Promise<string | null> {
    if (passo.prioridade === null) return null;
    return this.encaminhamentos.criar(tx, sessaoId, passo.prioridade);
  }

  /** US-06: acesso a dado individual identificável — sempre auditado. */
  async listarFila(profissionalId: string): Promise<CasoNaFila[]> {
    return this.banco.emTransacao(async (tx) => {
      const fila = await this.encaminhamentos.listarFila(tx);
      await this.auditoria.registrar(tx, {
        atorId: profissionalId,
        acao: 'FILA_CONSULTADA',
        entidade: 'encaminhamento',
        detalhes: { casosVisiveis: fila.length },
      });
      return fila;
    });
  }

  async registrarContato(
    profissionalId: string,
    id: string,
    observacao: string,
  ): Promise<ContatoRegistrado> {
    return this.banco.emTransacao(async (tx) => {
      const caso = await this.encaminhamentos.travar(tx, id);
      if (!caso) throw new RecursoNaoEncontradoError('Encaminhamento não encontrado.');
      if (caso.status !== 'NA_FILA') {
        throw new TransicaoInvalidaError('O contato deste caso já foi registrado.');
      }
      await this.encaminhamentos.registrarContato(tx, id, profissionalId, observacao);
      await this.crise.registrarContato(tx, caso.sessaoId, profissionalId);
      await this.auditoria.registrar(tx, {
        atorId: profissionalId,
        acao: 'CONTATO_REGISTRADO',
        entidade: 'encaminhamento',
        entidadeId: id,
      });
      return { encaminhamentoId: id, status: 'CONTATO_REALIZADO' };
    });
  }
}
