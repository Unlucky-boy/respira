# Deploy: Neon + Render + Vercel

Ordem: banco → API → frontend → CORS. Tempo estimado: 30 min. Tudo nos planos gratuitos.
**Nunca** cole a string de conexão ou o `JWT_SECRET` no Git ou em prompts de IA.

## 1. Neon (PostgreSQL)

1. Em neon.tech, entre com o GitHub e crie o projeto `respira` na região **AWS US East (N. Virginia)**,
   a mesma do Render no `render.yaml`. Cada requisição faz várias consultas; regiões distantes somam
   latência a cada uma. Versão do PostgreSQL: 16 ou mais.
   > Com dados reais de saúde, a região do dado seria uma questão de LGPD (ver ADR-001, proposta B).
   > No protótipo os dados são fictícios.
2. Em **Connection Details**, copie a *connection string* com `sslmode=require`. Guarde-a num
   gerenciador de senhas; ela será colada só no painel do Render.
3. (Opcional, recomendado) Crie uma *branch* `testes` para rodar `npm test` contra o Neon sem tocar
   nos dados da demonstração.

## 2. Render (API)

1. Em render.com → **New → Blueprint** → selecione o repositório. O `render.yaml` da raiz cria o
   serviço `respira-api` (Node, plano free, `rootDir: backend`, health check em `/health`).
2. Preencha as variáveis pedidas:
   - `DATABASE_URL` = string do Neon;
   - `CORS_ORIGINS` = URL da Vercel (preencha depois do passo 3; pode começar com `http://localhost:5173`).
   - `JWT_SECRET` é gerado pelo próprio Render.
3. O *build* compila; o *start* roda `npm run migrar` (só aplica migrations novas) e sobe a API.
4. Popular com dados fictícios, uma única vez: no serviço, **Shell** → `npm run popular`.
   (No plano free sem Shell: rode localmente `DATABASE_URL=<string do Neon> npm run popular`.)
5. Teste: `https://respira-api.onrender.com/health` → `{"api":"ok","banco":"ok",...}`.

> **Hibernação:** o plano gratuito dorme após ~15 min sem acesso. O primeiro acesso depois disso
> levou **[medir e anotar] s** no nosso teste. O frontend avisa o usuário depois de 4 s.
> Antes da demonstração, abra o `/health` uns 2 minutos antes.

## 3. Vercel (frontend)

1. Em vercel.com → **Add New → Project** → importe o repositório.
2. **Root Directory:** `frontend`. Framework: Vite (detectado). Build: `npm run build`; saída: `dist`.
3. **Environment Variables:** `VITE_API_URL` = URL do Render, sem barra no final.
4. Deploy. O `vercel.json` já redireciona as rotas da SPA para o `index.html`.
5. Teste: `https://<seu-app>.vercel.app/status` → "API OK · Banco OK".

## 4. Fechar o CORS

No Render, troque `CORS_ORIGINS` pela URL exata da Vercel (ex. `https://respira-ufal.vercel.app`) e
salve (o Render reimplanta). Previews da Vercel têm outra URL: acrescente separando por vírgula, se
for usar.

## 5. Validar ponta a ponta

```bash
pip install playwright && playwright install chromium
python e2e/teste_aceite.py https://<seu-app>.vercel.app
```

Cole a saída no `docs/relatorio-de-testes.md`. O teste consome os estudantes fictícios 2026100005 e
2026100010; para repetir, recrie o banco (branch nova no Neon) e rode `npm run popular` de novo.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `/status` mostra "Não foi possível falar com o servidor" | `VITE_API_URL` errada, ou CORS sem a URL da Vercel |
| `/health` responde 503 com `banco: indisponivel` | `DATABASE_URL` errada ou sem `sslmode=require` |
| Deploy da API falha em `migrar` | Migration com erro; veja o log — nada é aplicado pela metade |
| Lista de pessoas vazia no login | Faltou `npm run popular` |
| 404 ao recarregar `/triagem` na Vercel | `Root Directory` não é `frontend` (o `vercel.json` não foi lido) |
