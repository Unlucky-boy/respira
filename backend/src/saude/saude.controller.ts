import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';
import { Publica } from '../auth/decoradores';
import { SaudeRepository } from './saude.repository';

export interface StatusDeSaude {
  api: 'ok';
  banco: 'ok' | 'indisponivel';
  verificadoEm: string;
}

/** Esqueleto ambulante (etapa 2): a API responde e consegue executar SELECT 1 no banco. */
@Controller('health')
export class SaudeController {
  constructor(private readonly saude: SaudeRepository) {}

  @Publica()
  @Get()
  async verificar(@Res({ passthrough: true }) resposta: Response): Promise<StatusDeSaude> {
    const bancoOk = await this.saude.bancoResponde();
    resposta.status(bancoOk ? 200 : 503);
    return {
      api: 'ok',
      banco: bancoOk ? 'ok' : 'indisponivel',
      verificadoEm: new Date().toISOString(),
    };
  }
}
