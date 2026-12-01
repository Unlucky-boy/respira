# Respira

Sistema de triagem de saúde mental para estudantes universitários — projeto acadêmico desenvolvido para a disciplina de **Tópicos em Sistemas de Informação** (UFAL).

> ⚠️ **O Respira é uma ferramenta de triagem e encaminhamento. Não é, e nunca será, uma ferramenta de diagnóstico.** Qualquer resultado apresentado pelo sistema deve ser interpretado como um indicativo inicial, não como avaliação clínica.

---

## O problema

Universitários enfrentam picos de ansiedade e depressão ligados ao calendário acadêmico (provas, TCC, matrícula), mas o acesso a serviços de psicologia costuma ser lento, estigmatizado ou desconhecido. O Respira busca resolver três dores ao mesmo tempo:

- **Aluno** — identificar precocemente que algo não vai bem, sem o constrangimento de procurar ajuda "do nada".
- **Serviço de psicologia** — priorizar atendimento por gravidade em vez de ordem de chegada.
- **Gestão universitária** — enxergar tendências agregadas (ex: pico de sintomas na semana de provas) para planejar campanhas e reforço de equipe.

## Como funciona

1. O estudante aceita um termo de consentimento explícito (LGPD).
2. Responde às escalas validadas **PHQ-9** (depressão) e **GAD-7** (ansiedade).
3. O sistema calcula a pontuação e classifica a severidade.
4. Se houver indício de risco (item 9 do PHQ-9), o protocolo de crise é acionado imediatamente, com prioridade máxima.
5. O estudante é encaminhado conforme a severidade — autoajuda, agendamento ou urgência — respeitando a capacidade real do serviço de psicologia.
6. A coordenação acadêmica acompanha tendências agregadas e anônimas por um dashboard, sem acesso a dado individual.

## Atores

| Ator | Papel |
|---|---|
| Estudante | Responde às escalas, recebe orientação/encaminhamento |
| Psicólogo / equipe de apoio | Recebe casos triados, prioriza atendimento |
| Coordenação / gestão acadêmica | Consome o dashboard agregado e anônimo |
| Administrador técnico | Mantém escalas e parametriza alertas |

## Base científica

- **Validação nacional:** Santos et al., 2013 — *Cadernos de Saúde Pública* (N=447, Pelotas/RS), ponto de corte > 9 no PHQ-9 com 77,5% de sensibilidade e 86,7% de especificidade.
- **Validação internacional em amostra universitária:** aplicação online do PHQ-9/GAD-7 validada contra entrevista clínica em 1368 estudantes.
- **Limitação declarada:** não foi encontrada validação específica do PHQ-9/GAD-7 em universitários brasileiros — fica registrado como trabalho futuro.

## Engenharia de requisitos

O processo completo (elicitação, análise, documentação e validação) está no [board do projeto](https://github.com/users/Unlucky-boy/projects/2), com épicos e Histórias de Usuário priorizadas por MoSCoW. As histórias do protótipo, com critérios de aceite, estão em [docs/01-historias-de-usuario.md](docs/01-historias-de-usuario.md).

**Pendência declarada:** o SLA de resposta humana no protocolo de crise depende de confirmação institucional externa e está marcado como risco documentado, não como requisito fechado. O sistema registra o horário de cada etapa do alerta para que o SLA possa ser medido.

## Protótipo publicado

| | URL |
|---|---|
| Frontend (Vercel) | [respira-sage.vercel.app](https://respira-sage.vercel.app) |
| API (Render) · health | [respira-api-xoks.onrender.com/health](https://respira-api-xoks.onrender.com/health) |
| Página de status | [respira-sage.vercel.app/status](https://respira-sage.vercel.app/status) → "API OK · Banco OK" |

> ⏱️ **O backend gratuito do Render hiberna** após ~15 min sem acesso. O primeiro acesso depois disso levou **[medir] segundos** no nosso teste. O frontend avisa o usuário quando a resposta demora.

**Como testar:** abra o frontend, escolha uma pessoa fictícia. Estudante sem triagem: *Elisa Rocha* ou *Joana Teles*. Equipe de psicologia: *Helena Prado*. Para ver o fluxo de crise, marque "Vários dias" ou mais na última pergunta do PHQ-9.

## Escopo do protótipo

US-01 (simplificada, [ADR-004](docs/adr/ADR-004-login-de-demonstracao.md)), US-02, US-03, US-04, US-05, US-06 e US-08. Fora: painel da gestão (US-07, só a base analítica), administração de escalas (US-09, só o modelo de dados) e tela de auditoria (US-10, só a gravação).

## Stack técnica

Coerente com o [ADR-001](docs/adr/ADR-001-monolito-modular.md):

- **Backend:** Node.js 22 + NestJS 10 (monólito modular), `pg` com SQL explícito, JWT, class-validator. Worker de notificações lendo uma outbox transacional ([ADR-002](docs/adr/ADR-002-alerta-com-outbox.md)).
- **Banco:** PostgreSQL 16 (Neon), migrations em SQL versionadas.
- **Frontend:** React 18 + TypeScript + Vite, React Router.
- **Qualidade:** ESLint (limites de função, parâmetros e complexidade; jsx-a11y) e Prettier nos dois lados; Jest + Supertest com PostgreSQL real; Vitest + Testing Library; Playwright para aceite; GitHub Actions.
- **Hospedagem:** Neon + Render + Vercel ([ADR-005](docs/adr/ADR-005-hospedagem-e-worker-embutido.md), [guia de deploy](docs/deploy.md)).

## Como rodar localmente

Pré-requisitos: Node 22 e um PostgreSQL 16 (local ou uma *branch* do Neon).

```bash
# Backend
cd backend
cp .env.example .env          # preencha DATABASE_URL e JWT_SECRET
npm ci
npm run build
npm run migrar                # aplica as migrations
npm run popular               # pessoas e triagens fictícias
npm start                     # http://localhost:3000/health

# Frontend (outro terminal)
cd frontend
cp .env.example .env.local    # VITE_API_URL=http://localhost:3000
npm ci
npm run dev                   # http://localhost:5173

# Qualidade
npm run lint && npm test      # em cada pasta
python e2e/teste_aceite.py http://localhost:5173
```

## Estrutura do repositório

```
AGENTS.md            guia de código para pessoas e IA (CLAUDE.md aponta para ele)
docs/                pacote de contexto: histórias, ADRs, C4, contrato da API, modelo de dados,
                     relatório de testes, deploy, registro de uso de IA, retrospectiva
backend/             API NestJS: src/<módulo>, migrations/, seeds/, scripts/, test/
frontend/            SPA React: src/servicos (única camada que chama a API), paginas, componentes
e2e/                 teste de aceite no navegador (local ou URLs publicadas)
render.yaml          blueprint do Render
.github/workflows/   CI: lint, formatter, testes e build
```

## Uso de IA

Este projeto foi desenvolvido com apoio de IA, declarado em [docs/registro-uso-ia.md](docs/registro-uso-ia.md), com análise crítica em [docs/retrospectiva.pdf](docs/retrospectiva.pdf). O grupo é autor e responsável por todo o código entregue.

## Equipe

- João Gabriel Freitas
- Guilherme dos Santos Farias
- Kacio Gabriel Tenorio
- João Felipe Rufino

## Licença

Projeto acadêmico.