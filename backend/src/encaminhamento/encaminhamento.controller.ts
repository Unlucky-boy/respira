import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { Papeis, UsuarioAtual } from '../auth/decoradores';
import { UsuarioAutenticado } from '../auth/usuario';
import { CasoNaFila } from './encaminhamento.repository';
import { ContatoRegistrado, EncaminhamentoService } from './encaminhamento.service';

export class RegistroDeContatoDto {
  @IsString()
  @Length(3, 1000)
  observacao: string;
}

@Papeis('PSICOLOGIA')
@Controller('encaminhamentos')
export class EncaminhamentoController {
  constructor(private readonly encaminhamentos: EncaminhamentoService) {}

  @Get('fila')
  listarFila(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<CasoNaFila[]> {
    return this.encaminhamentos.listarFila(usuario.id);
  }

  @Post(':id/contato')
  @HttpCode(200)
  registrarContato(
    @UsuarioAtual() usuario: UsuarioAutenticado,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RegistroDeContatoDto,
  ): Promise<ContatoRegistrado> {
    return this.encaminhamentos.registrarContato(usuario.id, id, dto.observacao);
  }
}
