import { Injectable } from '@nestjs/common';
import { AuditLogger } from '../auditoria/audit-logger';
import { BancoDeDados, Executor } from '../compartilhado/banco/banco-de-dados';
import {
  ConsentimentoAusenteError,
  ConsentimentoJaAtivoError,
  TermoDesatualizadoError,
} from '../compartilhado/erros-de-dominio';
import { Consentimento, ConsentimentoRepository } from './consentimento.repository';
import { TERMO_VIGENTE } from './termo-de-consentimento';

export interface SituacaoDoConsentimento {
  ativo: boolean;
  consentimento: Consentimento | null;
  versaoVigente: string;
}

@Injectable()
export class ConsentimentoService {
  constructor(
    private readonly banco: BancoDeDados,
    private readonly consentimentos: ConsentimentoRepository,
    private readonly auditoria: AuditLogger,
  ) {}

  async consultarSituacao(usuarioId: string): Promise<SituacaoDoConsentimento> {
    const consentimento = await this.consentimentos.buscarAtivo(this.banco.executor, usuarioId);
    return { ativo: consentimento !== null, consentimento, versaoVigente: TERMO_VIGENTE.versao };
  }

  async aceitar(usuarioId: string, versaoTermo: string): Promise<Consentimento> {
    if (versaoTermo !== TERMO_VIGENTE.versao)
      throw new TermoDesatualizadoError(TERMO_VIGENTE.versao);
    return this.banco.emTransacao(async (tx) => {
      if (await this.consentimentos.travarAtivo(tx, usuarioId))
        throw new ConsentimentoJaAtivoError();
      const consentimento = await this.consentimentos.registrarAceite(tx, usuarioId, versaoTermo);
      await this.auditar(tx, usuarioId, 'CONSENTIMENTO_ACEITO', consentimento);
      return consentimento;
    });
  }

  /** US-08: a revogação bloqueia novas coletas imediatamente. */
  async revogar(usuarioId: string): Promise<Consentimento> {
    return this.banco.emTransacao(async (tx) => {
      const ativo = await this.consentimentos.travarAtivo(tx, usuarioId);
      if (!ativo) throw new ConsentimentoAusenteError();
      const revogado = await this.consentimentos.revogar(tx, ativo.id);
      await this.auditar(tx, usuarioId, 'CONSENTIMENTO_REVOGADO', revogado);
      return revogado;
    });
  }

  /** Chamado pela triagem DENTRO da transação dela (passo 2 do C4 nível 3). */
  async garantirAtivo(tx: Executor, usuarioId: string): Promise<void> {
    const ativo = await this.consentimentos.travarAtivo(tx, usuarioId);
    if (!ativo) throw new ConsentimentoAusenteError();
  }

  private auditar(tx: Executor, usuarioId: string, acao: string, c: Consentimento): Promise<void> {
    return this.auditoria.registrar(tx, {
      atorId: usuarioId,
      acao,
      entidade: 'consentimento',
      entidadeId: c.id,
      detalhes: { versaoTermo: c.versaoTermo },
    });
  }
}
