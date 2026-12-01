import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Ambiente, bearer, consentir, criarAmbiente, SEM_RISCO } from './ambiente';

describe('Plataforma · health, auditoria, base analítica e contrato', () => {
  let amb: Ambiente;
  beforeAll(async () => (amb = await criarAmbiente()));
  afterAll(() => amb.fechar());

  it('GET /health confirma API e banco (esqueleto ambulante)', async () => {
    const { body } = await amb.http.get('/health').expect(200);
    expect(body).toMatchObject({ api: 'ok', banco: 'ok' });
  });

  it('CORS libera só as origens configuradas', async () => {
    const permitida = await amb.http.get('/health').set('Origin', 'http://localhost:5173');
    expect(permitida.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    const outra = await amb.http.get('/health').set('Origin', 'https://site-estranho.com');
    expect(outra.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('login de demonstração recusa usuário inexistente', async () => {
    const { body } = await amb.http
      .post('/auth/login-demo')
      .send({ idInstitucional: 'ninguem' })
      .expect(401);
    expect(body.erro).toBe('CREDENCIAL_INVALIDA');
  });

  it('o token carrega só id e papel; o perfil vem de /auth/eu', async () => {
    const token = await amb.entrar('2026100001');
    const conteudo = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    expect(Object.keys(conteudo).sort()).toEqual(['exp', 'iat', 'id', 'papel']);
    const { body } = await amb.http.get('/auth/eu').set(bearer(token)).expect(200);
    expect(body.curso).toBe('Sistemas de Informação');
  });

  it('a trilha de auditoria é append-only: o banco recusa UPDATE, DELETE e TRUNCATE', async () => {
    await amb.http.get('/auth/usuarios-demo').expect(200);
    await amb.entrar('2026100001');
    await expect(amb.sql('UPDATE audit_log SET acao = $1', ['ADULTERADO'])).rejects.toThrow(
      /append-only/,
    );
    await expect(amb.sql('DELETE FROM audit_log')).rejects.toThrow(/append-only/);
    await expect(amb.sql('TRUNCATE audit_log')).rejects.toThrow(/append-only/);
  });

  it('base analítica suprime grupos com menos de 5 respondentes (ADR-003)', async () => {
    const curso5 = ['2026100001', '2026100002', '2026100003', '2026100004', '2026100005'];
    for (const id of [...curso5, '2026100007']) {
      const token = await amb.entrar(id);
      await consentir(amb, token);
      await amb.http.post('/triagens').set(bearer(token)).send(SEM_RISCO).expect(201);
    }
    const linhas = await amb.sql<{ curso: string; respondentes: string }>(
      'SELECT curso, respondentes FROM analitico.respondentes_por_curso',
    );
    expect(linhas).toEqual([
      expect.objectContaining({ curso: 'Sistemas de Informação', respondentes: '5' }),
    ]);
    const distribuicao = await amb.sql<Record<string, unknown>>(
      'SELECT * FROM analitico.distribuicao_severidade',
    );
    expect(distribuicao.every((linha) => !('nome' in linha) && !('email' in linha))).toBe(true);
  });

  it('toda rota implementada está documentada em docs/openapi.yaml', () => {
    const contrato = readFileSync(
      join(__dirname, '..', '..', '..', 'docs', 'openapi.yaml'),
      'utf8',
    );
    const roteador = amb.app.getHttpAdapter().getInstance()._router;
    const rotas: string[] = roteador.stack
      .filter((camada: { route?: unknown }) => camada.route)
      .map((camada: { route: { path: string; methods: Record<string, boolean> } }) => {
        const metodo = Object.keys(camada.route.methods)[0];
        return `${metodo} ${camada.route.path.replace(/:(\w+)/g, '{$1}')}`;
      });
    const documentadas = new Set<string>();
    let caminhoAtual = '';
    for (const linha of contrato.split('\n')) {
      const caminho = linha.match(/^ {2}(\/\S*):\s*$/);
      const metodo = linha.match(/^ {4}(get|post|put|patch|delete):\s*$/);
      if (caminho) caminhoAtual = caminho[1];
      if (metodo) documentadas.add(`${metodo[1]} ${caminhoAtual}`);
    }
    expect(rotas.filter((rota) => !documentadas.has(rota))).toEqual([]);
    expect([...documentadas].filter((rota) => !rotas.includes(rota))).toEqual([]);
  });
});
