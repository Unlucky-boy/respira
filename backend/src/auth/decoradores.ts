import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Papel, UsuarioAutenticado } from './usuario';

export const ROTA_PUBLICA = 'rotaPublica';
export const PAPEIS_EXIGIDOS = 'papeisExigidos';

/** Libera a rota da autenticação. Use só onde não há dado pessoal. */
export const Publica = (): MethodDecorator & ClassDecorator => SetMetadata(ROTA_PUBLICA, true);

/** Restringe a rota aos papéis informados. */
export const Papeis = (...papeis: Papel[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PAPEIS_EXIGIDOS, papeis);

export const UsuarioAtual = createParamDecorator(
  (_dado: unknown, contexto: ExecutionContext): UsuarioAutenticado =>
    contexto.switchToHttp().getRequest().usuario,
);
