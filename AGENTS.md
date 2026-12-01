# Guia de código do Respira (para pessoas e para IA)

Este arquivo é lido automaticamente por agentes de código (Claude Code, Codex, Cursor, Copilot).
Em chats que não leem o repositório, **cole este arquivo no início de cada conversa**.
Revisado e aprovado pelo grupo em [dd/mm/2026]. Mudou uma regra? Mude aqui e no linter juntos.

## 0. Restrição inegociável

O Respira faz **triagem e encaminhamento, nunca diagnóstico**. Nenhum texto, nome de variável ou
mensagem pode afirmar que o estudante "tem" um transtorno. Use "suas respostas indicam sintomas em
nível X". Em crise, a orientação de crise prevalece sobre qualquer outra mensagem.

## 1. Arquitetura (ADR-001 a ADR-005)

Monólito modular NestJS + PostgreSQL; SPA React. Um módulo por fronteira do domínio em
`backend/src/<modulo>/`: `consentimento`, `triagem`, `crise`, `encaminhamento`, `auditoria`,
`auth`, `saude`.

| Camada | Arquivo | Pode | Não pode |
|---|---|---|---|
| Controller | `*.controller.ts` | rotas, DTO de entrada, `@Papeis`, chamar 1 service | regra de negócio, SQL, `try/catch` |
| Service | `*.service.ts` | orquestrar, abrir transação (`BancoDeDados.emTransacao`), auditar | SQL, conhecer HTTP |
| Domínio | `*/dominio/*.ts` | regras puras (classificação, crise, prioridade) | importar Nest, banco ou HTTP |
| Repositório | `*.repository.ts` | **único lugar com SQL**; recebe o `Executor` | regra de negócio |
| Frontend · serviço | `src/servicos/` | **único lugar que chama a API** | estado de tela |
| Frontend · páginas/componentes | `src/paginas/`, `src/componentes/` | estado de tela, chamar `respira.*` | `fetch`, URL fixa |

Regras do fluxo crítico (não negociáveis):
- Resposta, resultado, encaminhamento, alerta e outbox: **uma transação** (ADR-002).
- Nunca notificar dentro da requisição. Notificação só pelo worker lendo a `outbox`.
- A gestão só lê o schema `analitico` (ADR-003).
- Toda leitura de dado individual identificável é auditada (`AuditLogger`, dentro da transação).

## 2. Nomes

- Domínio em **português**, como nas histórias: `Consentimento`, `TriagemService`, `garantirAtivo`,
  `listarFila`. Termos do framework ficam como são (`Controller`, `Module`, `useEffect`).
- Funções começam com verbo (`registrarContato`, `buscarVigentes`); booleanos são perguntas
  (`indicaRisco`, `bancoResponde`).
- Sem abreviações (`resp`, `tmp`, `data2`). Erros terminam em `Error`.
- Banco: `snake_case`, singular (`alerta_crise`). API e TS: `camelCase`.

## 3. Limites (verificados pelo ESLint)

| Regra | Limite | Onde está |
|---|---|---|
| Linhas por função | 40 (backend), 60 (componentes React) | `max-lines-per-function` |
| Parâmetros | 4; agrupe em objeto com nome do domínio | `no-restricted-syntax` / `max-params` |
| Dependências por construtor (DI) | 7 | `no-restricted-syntax` |
| Complexidade ciclomática | 8 | `complexity` |
| Aninhamento | 3 | `max-depth` |
| Linhas por arquivo | 250 | `max-lines` |
| `any`, `console`, `==` | proibidos | regras próprias |

> Construtores de DI têm limite próprio porque o `TriagemService` recebe exatamente as setas do
> C4 nível 3 (decisão do grupo; ver registro de uso de IA).

## 4. Erros

- Serviços lançam **erros de domínio** (`compartilhado/erros-de-dominio.ts`) com código estável.
  Só o `FiltroDeErros` conhece HTTP. Nada de `throw new Error('erro')` genérico para regra de negócio.
- Formato único de resposta de erro: `{ erro, mensagem, detalhes? }`, mensagem pronta para o usuário.
- Nunca `catch` vazio; nunca engolir erro sem registrar. Erro de configuração (ex.: escala sem faixa)
  vira 500 e aparece no log.
- Frontend: todo carregamento trata `carregando`, `lento` (Render acordando), `erro` (com "Tentar de
  novo") e lista vazia (com o que fazer). Use `useRequisicao`.

## 5. Comentários

- Comente o **porquê** (decisão, ADR, risco), nunca o que o código já diz.
- Toda classe de serviço/política tem uma linha dizendo qual história ou ADR implementa.

## 6. Testes (obrigatórios em toda mudança)

- Regra de domínio nova ⇒ teste unitário, incluindo fronteiras (4/5, 9/10…).
- Endpoint novo ⇒ teste de integração contra PostgreSQL real (`test/integracao`), cobrindo sucesso,
  erro de validação, erro de domínio e permissão; e o endpoint no `docs/openapi.yaml` (há teste que
  confere).
- Fluxo de tela novo ⇒ teste em `frontend/test` usando papéis acessíveis (`getByRole`, `getByLabelText`).
- `npm run lint && npm test` sem erros antes de cada commit.

## 7. Segurança e dados

- Segredos só em variáveis de ambiente; `.env.example` sem valores reais. Nunca em prompts.
- Só dados fictícios, inclusive em prompts e prints.
- Dependência nova: confirmar que existe, é mantida e fixar versão exata.
- Acessibilidade: rótulo em todo campo, foco visível, uso completo pelo teclado, contraste ≥ 4,5:1.

## 8. Estrutura fixa de prompt

```
CONTEXTO: Respira (triagem, NÃO diagnóstico). Siga o AGENTS.md. Arquivos relevantes: <lista>.
TAREFA: <uma história ou um endpoint/tela por vez>, ex.: "POST /encaminhamentos/:id/contato (US-06)".
CRITÉRIOS DE QUALIDADE: limites da seção 3; erros da seção 4; nomes da seção 2.
RESTRIÇÕES: camadas da seção 1; nenhuma dependência nova sem justificar; não altere outros módulos.
FORMATO DE SAÍDA: só os arquivos alterados/criados, completos, + os testes; ao final, lista de riscos
e de suposições que você fez.
```

## 9. Checklist de revisão do código gerado

- [ ] Nomes do domínio; funções curtas; ≤ 4 parâmetros
- [ ] Nenhuma regra de negócio no controller; nenhum SQL fora do repositório; nenhum `fetch` fora de `servicos/`
- [ ] Erros específicos com código; nada de `catch` genérico
- [ ] Transação única no fluxo de crise; auditoria dentro da transação
- [ ] Nenhuma linguagem de diagnóstico; aviso de não diagnóstico presente
- [ ] Testes novos passando; `openapi.yaml` atualizado
- [ ] Alguém do grupo consegue explicar cada linha
