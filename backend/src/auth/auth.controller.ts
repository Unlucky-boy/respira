import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { IsString, Length } from 'class-validator';
import { AuthService, SessaoAutenticada } from './auth.service';
import { Publica, UsuarioAtual } from './decoradores';
import { Usuario, UsuarioAutenticado } from './usuario';

export class LoginDemoDto {
  @IsString()
  @Length(1, 40)
  idInstitucional: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Publica()
  @Get('usuarios-demo')
  listarUsuariosDemo(): Promise<Usuario[]> {
    return this.auth.listarUsuariosDemo();
  }

  @Publica()
  @Post('login-demo')
  @HttpCode(200)
  entrarComoDemo(@Body() dto: LoginDemoDto): Promise<SessaoAutenticada> {
    return this.auth.entrarComoDemo(dto.idInstitucional);
  }

  @Get('eu')
  buscarPerfil(@UsuarioAtual() usuario: UsuarioAutenticado): Promise<Usuario> {
    return this.auth.buscarPerfil(usuario.id);
  }
}
