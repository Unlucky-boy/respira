# Relatório de testes

**Data da execução:** 01/12/2026 · **Ambiente:** local (PostgreSQL 16, Node 22, Chromium) ·
**Publicado:** [preencher após rodar o E2E contra as URLs da Vercel/Render]

## Resumo

| Camada | Ferramenta | Testes | Resultado |
|---|---|---|---|
| Backend · unidade (domínio puro) | Jest | 37 | ✅ todos passaram |
| Backend · integração (API + PostgreSQL real) | Jest + Supertest | 37 | ✅ todos passaram |
| Frontend · componentes e serviço | Vitest + Testing Library | 10 | ✅ todos passaram |
| Aceite ponta a ponta no navegador | Playwright (`e2e/teste_aceite.py`) | 6 critérios | ✅ todos passaram |
| Lint + formatter (backend e frontend) | ESLint + Prettier | — | ✅ zero erros |

Cobertura do backend: 96% das linhas, 94% das funções, 74% dos ramos.

Os testes de integração **não usam mock de banco**: cada arquivo recria o schema a partir das
migrations em um banco vazio — o que também prova que as migrations rodam do zero.

## Critérios de aceite × evidência

| Critério | Evidência |
|---|---|
| Sem consentimento, nada é gravado | `consentimento.spec` · E2E "recusar o termo" |
| Revogar bloqueia nova triagem | `consentimento.spec` · E2E US-08 |
| Faixas corretas nas fronteiras (4/5, 9/10, 14/15, 19/20) | `classificador-de-escala.spec` (21 casos) |
| Aviso de não diagnóstico em todo resultado; sem linguagem diagnóstica | `triagem.spec` · E2E |
| Item 9 ≥ 1 ⇒ crise, prioridade 100, mesmo com escore mínimo | `crise-policy.spec` · `crise.spec` |
| Resposta + alerta + outbox na mesma transação (tudo ou nada) | `crise.spec` "se qualquer passo falha" |
| Cenário 1: SMS fora do ar ⇒ alerta não se perde; reenvio com backoff | `crise.spec` (3 testes encadeados) |
| Horários do alerta para medir o SLA | `crise.spec` · `fila.spec` |
| Fila: crise no topo, depois severidade, depois chegada | `fila.spec` · E2E |
| Registro de contato: 200 / 409 / 404 / 400 | `fila.spec` |
| Acesso à fila auditado; auditoria append-only (UPDATE/DELETE/TRUNCATE) | `fila.spec` · `plataforma.spec` |
| Base analítica suprime grupos < 5 | `plataforma.spec` |
| CORS só para a origem configurada | `plataforma.spec` |
| Toda rota implementada está no `openapi.yaml` e vice-versa | `plataforma.spec` |
| Triagem completa só pelo teclado | `telas.spec` · E2E |
| Estados de carregamento lento, erro e lista vazia | `telas.spec` · `cliente-http.spec` |

## Defeitos encontrados durante os testes

| # | Defeito | Como apareceu | Correção |
|---|---|---|---|
| 1 | `TRUNCATE` esvaziava a trilha "append-only" | Ao planejar como zerar o banco para o E2E | Gatilho `BEFORE TRUNCATE` + teste |
| 2 | Em crise, a faixa mínima dizia "poucos sintomas… continue cuidando do sono" logo abaixo do bloco de crise | Revisão visual do screenshot do E2E (nenhum teste pegava) | `mensagemDaFaixa()` no domínio + testes |
| 3 | Contato registrado antes do envio deixava `notificado_em` nulo para sempre | Inspeção do banco depois do E2E | `marcarNotificado` grava o 1º envio em qualquer status + teste |
| 4 | View analítica vazia com os dados de seed | Consulta manual após os seeds | Nova view por curso; ambiguidade registrada no ADR-003 |

## Como reproduzir

```bash
cd backend && npm test                     # precisa de DATABASE_URL_TEST (banco descartável)
cd frontend && npm test
python e2e/teste_aceite.py http://localhost:4173            # local
python e2e/teste_aceite.py https://<seu-app>.vercel.app      # publicado
```

## Execução contra as URLs publicadas

[Colar aqui a saída de `python e2e/teste_aceite.py <URL da Vercel>` depois do deploy, com data.]
