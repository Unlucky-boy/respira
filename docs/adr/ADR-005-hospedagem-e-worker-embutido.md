# ADR-005 · Hospedagem gratuita (Neon, Render, Vercel) e worker embutido

**Status:** Aceito para o protótipo

## Contexto
A atividade exige Neon (PostgreSQL), Render (backend) e Vercel (frontend), em planos gratuitos. O C4
nível 2 prevê o worker como container separado, mas o Render não tem *background worker* gratuito, e o
serviço web gratuito hiberna após ~15 min sem acesso.

## Decisão
- O worker roda **dentro do processo da API** (`WORKER_EMBUTIDO=true`), num ciclo de 5 s. O código é o
  mesmo do processo separado (`npm run worker`); com plano pago basta desligar a flag e subir o worker.
- SQL explícito com `pg` (sem ORM): migrations em SQL puro e um executor próprio (`scripts/migrar.ts`)
  que roda no início de cada deploy.
- Neon via `DATABASE_URL` com `sslmode=require`; segredos só em variáveis de ambiente.

## Consequências
- Enquanto a API hiberna, o worker também para. **O alerta não se perde** (está no banco), mas a
  notificação só sai quando a API acordar. Em produção real, isso exige worker dedicado ou um
  "despertador" externo — registrado como risco.
- Primeiro acesso após hibernar leva cerca de 1 minuto; o frontend avisa isso ao usuário.
