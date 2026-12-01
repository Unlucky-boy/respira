# Pacote de contexto do Respira

Leia nesta ordem para entender o que foi construído e por quê.

| # | Documento | O que responde |
|---|---|---|
| 1 | [Histórias de usuário e critérios de aceite](01-historias-de-usuario.md) | O que o protótipo faz e como sabemos que funciona |
| 2 | ADRs: [001](adr/ADR-001-monolito-modular.md) · [002](adr/ADR-002-alerta-com-outbox.md) · [003](adr/ADR-003-base-analitica-anonimizada.md) · [004](adr/ADR-004-login-de-demonstracao.md) · [005](adr/ADR-005-hospedagem-e-worker-embutido.md) | Por que esta arquitetura e o que mudou no protótipo |
| 3 | C4: [contexto](c4/c4-1-contexto.svg) · [containers](c4/c4-2-containers.svg) · [componentes da triagem](c4/c4-3-componentes-triagem.svg) | Como o sistema se divide (fontes `.mmd` editáveis) |
| 4 | [Contrato da API (OpenAPI)](openapi.yaml) | Cada endpoint com entrada, saída e erros |
| 5 | [Modelo de dados](modelo-de-dados.md) + [diagrama ER](modelo-er.svg) | Onde cada história guarda seus dados |
| 6 | [Guia de código](../AGENTS.md) | Regras de camadas, nomes, limites, erros, testes e prompt |
| 7 | [Relatório de testes](relatorio-de-testes.md) | Evidência de cada critério de aceite |
| 8 | [Deploy](deploy.md) | Neon + Render + Vercel, passo a passo |
| 9 | [Registro de uso de IA](registro-uso-ia.md) · [Retrospectiva](retrospectiva.pdf) | Como a IA foi usada e o que aprendemos |
| — | [Telas](telas/) | Capturas geradas pelo teste de aceite |

## Resumo em um parágrafo

O estudante entra, aceita o termo de consentimento e responde PHQ-9 e GAD-7 uma pergunta por vez.
O backend classifica pelas faixas padronizadas e, numa única transação, grava o resultado, coloca o
caso na fila por severidade e — se o item 9 do PHQ-9 for ≥ 1 — grava um alerta de crise e uma
mensagem numa outbox. Um worker notifica a equipe e reenvia até confirmar, então o alerta nunca se
perde, mesmo com o e-mail/SMS fora do ar. A psicologia vê a fila com as crises no topo e registra o
contato; cada etapa do alerta tem horário, para medir o SLA. Tudo fica numa trilha de auditoria que o
próprio banco impede de alterar. **Triagem e encaminhamento, nunca diagnóstico.**

## Contrato da API em resumo

| Método e rota | Papel | HU | Erros principais |
|---|---|---|---|
| `GET /health` | público | — | 503 se o banco não responde |
| `GET /auth/usuarios-demo` · `POST /auth/login-demo` | público | US-01 | 401, 404 se desabilitado |
| `GET /auth/eu` | qualquer | US-01 | 401 |
| `GET /consentimentos/termo` | público | US-02 | — |
| `GET /consentimentos/meu` · `POST /consentimentos` | estudante | US-02 | 409 termo desatualizado / já ativo |
| `POST /consentimentos/revogacao` | estudante | US-08 | 403 sem consentimento ativo |
| `GET /triagens/escalas` | estudante | US-03 | — |
| `POST /triagens` | estudante | US-03/04/05 | 400 formato, 403 sem consentimento, 422 itens |
| `GET /triagens/minhas` | estudante | US-04 | — |
| `GET /encaminhamentos/fila` | psicologia | US-06 | 403 |
| `POST /encaminhamentos/{id}/contato` | psicologia | US-05/06 | 400, 404, 409 já registrado |

Formato de erro: `{ "erro": "CODIGO_ESTAVEL", "mensagem": "texto para o usuário", "detalhes"?: ... }`.
