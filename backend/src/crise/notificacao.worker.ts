import {
  Inject,
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { BancoDeDados, Executor } from '../compartilhado/banco/banco-de-dados';
import { CONFIGURACAO, Configuracao } from '../config/configuracao';
import { AlertaCriseRepository } from './alerta-crise.repository';
import { MensagemDaOutbox, OutboxRepository } from './outbox.repository';
import { PROVEDOR_DE_NOTIFICACAO, ProvedorDeNotificacao } from './provedor-de-notificacao';

const INTERVALO_MS = 5_000;
const TAMANHO_DO_LOTE = 10;
const ESPERA_BASE_S = 5;
const ESPERA_MAXIMA_S = 600;

/** Backoff exponencial: 5 s, 10 s, 20 s… até 10 min. Nunca desiste (ADR-002). */
export function calcularEspera(tentativasAnteriores: number): number {
  return Math.min(ESPERA_BASE_S * 2 ** tentativasAnteriores, ESPERA_MAXIMA_S);
}

/** Worker do C4 nível 2: lê a outbox, envia e reenvia até confirmar. */
@Injectable()
export class NotificacaoWorker implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(NotificacaoWorker.name);
  private temporizador: NodeJS.Timeout | null = null;
  private processando = false;

  constructor(
    private readonly banco: BancoDeDados,
    private readonly outbox: OutboxRepository,
    private readonly alertas: AlertaCriseRepository,
    @Inject(PROVEDOR_DE_NOTIFICACAO) private readonly provedor: ProvedorDeNotificacao,
    @Inject(CONFIGURACAO) private readonly configuracao: Configuracao,
  ) {}

  onApplicationBootstrap(): void {
    if (this.configuracao.workerEmbutido) this.iniciar();
  }

  iniciar(): void {
    if (this.temporizador) return;
    this.temporizador = setInterval(() => void this.executarCiclo(), INTERVALO_MS);
    this.logger.log('Worker da outbox iniciado.');
  }

  onModuleDestroy(): void {
    if (this.temporizador) clearInterval(this.temporizador);
  }

  /** Processa um lote; devolve quantas mensagens foram confirmadas. Usado também nos testes. */
  async processarLote(): Promise<number> {
    return this.banco.emTransacao(async (tx) => {
      const mensagens = await this.outbox.reservarPendentes(tx, TAMANHO_DO_LOTE);
      let enviadas = 0;
      for (const mensagem of mensagens) {
        if (await this.entregar(tx, mensagem)) enviadas++;
      }
      return enviadas;
    });
  }

  private async entregar(tx: Executor, mensagem: MensagemDaOutbox): Promise<boolean> {
    try {
      const { alertaId, sessaoId } = mensagem.payload;
      await this.provedor.enviar({ alertaId, sessaoId });
      await this.outbox.marcarEnviada(tx, mensagem.id);
      await this.alertas.marcarNotificado(tx, alertaId);
      return true;
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : String(erro);
      await this.outbox.agendarNovaTentativa(
        tx,
        mensagem.id,
        calcularEspera(mensagem.tentativas),
        motivo,
      );
      this.logger.warn(
        `Falha ao notificar (mensagem ${mensagem.id}); nova tentativa agendada: ${motivo}`,
      );
      return false;
    }
  }

  private async executarCiclo(): Promise<void> {
    if (this.processando) return;
    this.processando = true;
    try {
      await this.processarLote();
    } catch (erro) {
      this.logger.error(`Ciclo do worker falhou: ${erro instanceof Error ? erro.message : erro}`);
    } finally {
      this.processando = false;
    }
  }
}
