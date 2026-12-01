import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { PAPEIS_EXIGIDOS, ROTA_PUBLICA } from './decoradores';
import { Papel, UsuarioAutenticado } from './usuario';

type RequisicaoAutenticada = Request & { usuario?: UsuarioAutenticado };

/** Guarda global: toda rota exige JWT válido, salvo as marcadas com @Publica(). */
@Injectable()
export class GuardaDeAutenticacao implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    const alvos = [contexto.getHandler(), contexto.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(ROTA_PUBLICA, alvos)) return true;
    const requisicao = contexto.switchToHttp().getRequest<RequisicaoAutenticada>();
    requisicao.usuario = await this.autenticar(requisicao);
    this.autorizar(
      requisicao.usuario,
      this.reflector.getAllAndOverride<Papel[]>(PAPEIS_EXIGIDOS, alvos),
    );
    return true;
  }

  private async autenticar(requisicao: Request): Promise<UsuarioAutenticado> {
    const [tipo, token] = (requisicao.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new UnauthorizedException('Faça login para continuar.');
    try {
      const { id, papel } = await this.jwt.verifyAsync<UsuarioAutenticado>(token);
      return { id, papel };
    } catch {
      throw new UnauthorizedException('Sessão expirada ou inválida. Faça login novamente.');
    }
  }

  private autorizar(usuario: UsuarioAutenticado, papeis: Papel[] | undefined): void {
    if (papeis && !papeis.includes(usuario.papel)) {
      throw new ForbiddenException('Seu perfil não tem acesso a este recurso.');
    }
  }
}
