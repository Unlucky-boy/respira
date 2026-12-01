# Registro de uso de IA

Modelo do apêndice da atividade. **Omitir ou falsear este registro é falta de integridade acadêmica**,
então ele descreve o que aconteceu, inclusive o que não seguiu a recomendação da atividade.

## Como a IA foi usada

| Item | Valor |
|---|---|
| Ferramenta | Claude (Anthropic), modelo Claude Opus 5.5, em claude.ai, com ambiente de execução de código (terminal Linux, PostgreSQL local, navegador headless) |
| Plano | [preencher: gratuito / Pro / outro] |
| Quem operou | [preencher: nome do integrante] |
| Insumos dados à IA | PDF da atividade, deck do projeto arquitetural (v3), resumo do projeto e `.zip` do repositório (só o README) |
| Prompt | Um único prompt amplo: *"leia a atividade e todo o contexto do que já fizemos, finalize a atividade toda"*, seguido de *"continuar"* |
| Dados pessoais / segredos em prompts | Nenhum. Só dados fictícios; a string do Neon e o `JWT_SECRET` nunca passaram pela IA |

**Desvio declarado:** a atividade recomenda pedidos pequenos, um endpoint por vez. Nós fizemos um
pedido único. A IA dividiu o trabalho em incrementos e verificou cada um (testes contra PostgreSQL
real, linter, navegador), mas **a revisão humana veio depois, não a cada incremento**. Isso está
analisado na retrospectiva (pergunta 6).

Nas linhas abaixo, "Ajustes" são correções que a própria IA fez depois de verificar o resultado.
As revisões e alterações feitas pelo grupo estão na segunda tabela.

## Etapas anteriores (projeto arquitetural)

| Data | Ferramenta (plano) | Etapa | Prompt (resumo) | Resultado e verificação | Ajustes manuais |
|---|---|---|---|---|---|
| [data] | [ferramenta] ([plano]) | Arquitetura | Propor 2 arquiteturas (backend próprio × BaaS) com prós, contras e o que acontece com o alerta se a notificação falhar; não recomendar (slide 11) | Duas propostas comparáveis; levantou lock-in e região do dado | Grupo trocou notificação síncrona por outbox, BI no banco principal por schema anonimizado, Redis por tabela; rebaixou escala para peso 1 (slide 15) |
| [data] | [ferramenta] ([plano]) | C4 | Diagramas C4 a partir das decisões | Revisados pelo grupo (slide 21) | [preencher] |

## Esta atividade (sessão de geração)

| Data | Ferramenta (plano) | Etapa | Prompt (resumo) | Resultado e verificação | Ajustes |
|---|---|---|---|---|---|
| 01/12 | Claude Opus 5.5 ([plano]) | 1. Contexto | Ler atividade + deck e montar `/docs` | Histórias com critérios de aceite ligados a testes; ADR-004 e 005 para as divergências; `openapi.yaml` | Teste automático confere rotas × `openapi.yaml` nos dois sentidos |
| 01/12 | idem | 2. Esqueleto | `/health` com `SELECT 1`, CORS, `.env.example` | `curl` local OK; teste de CORS (origem permitida × estranha) | Deploy **não** feito pela IA (sem acesso às contas) |
| 01/12 | idem | 3. Guia | `AGENTS.md` + ESLint/Prettier a partir dos ADRs | Linter acusou construtores de DI com 5–7 parâmetros | Limite separado (7) para construtores; verificado que função comum com 5 parâmetros continua barrada. **Grupo deve aprovar** |
| 01/12 | idem | 4. Banco | Migrations, seeds e diagrama ER a partir das HUs | Migrations rodam do zero; seeds criados pelos serviços reais | (a) View analítica vazia com seeds: supressão por célula × por curso — nova view e pendência no ADR-003. (b) **`TRUNCATE` apagava a trilha "append-only"** (28 linhas apagadas no teste) — gatilho novo + teste |
| 01/12 | idem | 5. Backend | Um módulo por vez, com testes | 74 testes (37 unit., 37 integração) contra PostgreSQL real; 95% de cobertura | **`notificado_em` ficava nulo** quando o contato era registrado antes do envio — perdia o dado do SLA; corrigido + teste |
| 01/12 | idem | 6. Frontend | Telas por história, serviço único, estados, a11y | 10 testes; lint com jsx-a11y; triagem só pelo teclado | `requisitar` com complexidade 11 → dividida |
| 01/12 | idem | 7. Integração | Teste de aceite no navegador + screenshots | 6/6 critérios | 2 falhas iniciais eram premissas erradas **do teste** (ordem entre duas crises; link do CVV duplicado no rodapé). **Revisão visual achou "poucos sintomas" sob o bloco de crise** — regra nova no domínio + testes |
| 01/12 | idem | Docs | C4, ER, relatório de testes, deploy, este registro, rascunho da retrospectiva | Diagramas exportados e revisados visualmente | Rascunho da retrospectiva com campos que só o grupo pode preencher |

## Revisão e alterações do grupo

Preencham uma linha por revisão relevante. Exemplo de método: cada integrante revisa um módulo com
o checklist da seção 9 do `AGENTS.md` e registra aqui o que mudou.

| Data | Integrante | Ferramenta (plano) | Parte revisada | O que verificou | O que mudou à mão |
|---|---|---|---|---|---|
| | | | `backend/src/triagem` + `crise` | | |
| | | | `backend/src/consentimento` + `encaminhamento` + `auth` | | |
| | | | `backend/migrations` + `docs/modelo-de-dados.md` | | |
| | | | `frontend/src` | | |
| | | | Deploy (Neon, Render, Vercel) e E2E publicado | | |

## Proporção do código

| | Linhas (aprox.) | Aceito como veio | Ajustado | Reescrito à mão |
|---|---|---|---|---|
| Backend `src/` | 1.750 | [%] | [%] | [%] |
| Frontend `src/` | 1.250 | [%] | [%] | [%] |

Sugestão de medição: façam o primeiro commit com o código exatamente como a IA entregou e comparem
com o final (`git diff --stat <commit-ia> HEAD -- backend/src frontend/src`).
