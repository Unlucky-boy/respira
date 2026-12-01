import { Body, Controller, Get, Post } from '@nestjs/common';
import { Papeis, UsuarioAtual } from '../auth/decoradores';
import { UsuarioAutenticado } from '../auth/usuario';
import { Escala } from './dominio/escala';
import { EnvioDeTriagemDto } from './triagem.dto';
import { TriagemAnterior } from './triagem.repository';
import { ResultadoDaTriagem, TriagemService } from './triagem.service';

/** TriagemController do C4 nível 3: recebe, valida o formato e delega. Sem regra de negócio. */
@Papeis('ESTUDANTE')
@Controller('triagens')
export class TriagemController {
  constructor(private readonly triagens: TriagemService) {}

  @Get('escalas')
  buscarEscalasVigentes(): Promise<Escala[]> {
    return this.triagens.buscarEscalasVigentes();
  }

  @Post()
  registrar(
    @UsuarioAtual() usuario: UsuarioAutenticado,
    @Body() dto: EnvioDeTriagemDto,
  ): Promise<ResultadoDaTriagem> {
    return this.triagens.registrar(usuario.id, dto.respostas);
  }

  @Get('minhas')
  listarHistorico(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<TriagemAnterior[]> {
    return this.triagens.listarHistorico(usuario.id);
  }
}
