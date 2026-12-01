import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configurarApp } from './configurar-app';
import { CONFIGURACAO, Configuracao } from './config/configuracao';

async function iniciar(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configurarApp(app);
  app.enableShutdownHooks();
  const { porta } = app.get<Configuracao>(CONFIGURACAO);
  await app.listen(porta, '0.0.0.0');
  new Logger('Respira').log(`API ouvindo na porta ${porta}`);
}

void iniciar();
