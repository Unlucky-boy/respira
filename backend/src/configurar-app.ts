import { INestApplication, ValidationPipe } from '@nestjs/common';
import { FiltroDeErros } from './compartilhado/filtro-de-erros';
import { CONFIGURACAO, Configuracao } from './config/configuracao';

/** Configuração compartilhada entre main.ts e os testes de integração. */
export function configurarApp(app: INestApplication): void {
  const configuracao = app.get<Configuracao>(CONFIGURACAO);
  app.enableCors({ origin: configuracao.corsOrigins, methods: ['GET', 'POST'] });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new FiltroDeErros());
}
