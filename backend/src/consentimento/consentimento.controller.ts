import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { Papeis, Publica, UsuarioAtual } from '../auth/decoradores';
import { UsuarioAutenticado } from '../auth/usuario';
import { Consentimento } from './consentimento.repository';
import { ConsentimentoService, SituacaoDoConsentimento } from './consentimento.service';
import { TERMO_VIGENTE } from './termo-de-consentimento';

export class AceiteDto {
  @IsString()
  @Length(1, 20)
  versaoTermo: string;
}

@Controller('consentimentos')
export class ConsentimentoController {
  constructor(private readonly consentimentos: ConsentimentoService) {}

  @Publica()
  @Get('termo')
  consultarTermo(): typeof TERMO_VIGENTE {
    return TERMO_VIGENTE;
  }

  @Papeis('ESTUDANTE')
  @Get('meu')
  consultarSituacao(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<SituacaoDoConsentimento> {
    return this.consentimentos.consultarSituacao(usuario.id);
  }

  @Papeis('ESTUDANTE')
  @Post()
  aceitar(
    @UsuarioAtual() usuario: UsuarioAutenticado,
    @Body() dto: AceiteDto,
  ): Promise<Consentimento> {
    return this.consentimentos.aceitar(usuario.id, dto.versaoTermo);
  }

  @Papeis('ESTUDANTE')
  @Post('revogacao')
  @HttpCode(200)
  revogar(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<Consentimento> {
    return this.consentimentos.revogar(usuario.id);
  }
}
