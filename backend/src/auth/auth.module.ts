import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { CONFIGURACAO, Configuracao } from '../config/configuracao';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { GuardaDeAutenticacao } from './guarda-de-autenticacao';
import { UsuarioRepository } from './usuario.repository';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [CONFIGURACAO],
      useFactory: (configuracao: Configuracao) => ({
        secret: configuracao.jwtSecret,
        signOptions: { expiresIn: '8h' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    UsuarioRepository,
    { provide: APP_GUARD, useClass: GuardaDeAutenticacao },
  ],
})
export class AuthModule {}
