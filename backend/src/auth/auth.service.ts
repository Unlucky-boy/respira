import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuditLogger } from '../auditoria/audit-logger';
import { BancoDeDados } from '../compartilhado/banco/banco-de-dados';
import {
  CredencialInvalidaError,
  LoginDemoDesabilitadoError,
  RecursoNaoEncontradoError,
} from '../compartilhado/erros-de-dominio';
import { CONFIGURACAO, Configuracao } from '../config/configuracao';
import { Usuario, UsuarioAutenticado } from './usuario';
import { UsuarioRepository } from './usuario.repository';

export interface SessaoAutenticada {
  token: string;
  usuario: Usuario;
}

/**
 * ADR-004: no protótipo, o SSO institucional (OIDC) é substituído por um login de
 * demonstração com usuários fictícios. O restante do sistema só enxerga o JWT, então
 * trocar pelo IdP real muda apenas este serviço.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly jwt: JwtService,
    private readonly banco: BancoDeDados,
    private readonly auditoria: AuditLogger,
    @Inject(CONFIGURACAO) private readonly configuracao: Configuracao,
  ) {}

  async entrarComoDemo(idInstitucional: string): Promise<SessaoAutenticada> {
    this.exigirLoginDemo();
    const usuario = await this.usuarios.buscarPorIdInstitucional(idInstitucional);
    if (!usuario) throw new CredencialInvalidaError();
    const autenticado: UsuarioAutenticado = { id: usuario.id, papel: usuario.papel };
    await this.auditoria.registrar(this.banco.executor, {
      atorId: usuario.id,
      acao: 'LOGIN_DEMO',
      entidade: 'usuario',
      entidadeId: usuario.id,
    });
    return { token: await this.jwt.signAsync(autenticado), usuario };
  }

  async listarUsuariosDemo(): Promise<Usuario[]> {
    this.exigirLoginDemo();
    return this.usuarios.listarTodos();
  }

  async buscarPerfil(id: string): Promise<Usuario> {
    const usuario = await this.usuarios.buscarPorId(id);
    if (!usuario) throw new RecursoNaoEncontradoError('Usuário não encontrado.');
    return usuario;
  }

  private exigirLoginDemo(): void {
    if (!this.configuracao.loginDemoHabilitado) throw new LoginDemoDesabilitadoError();
  }
}
