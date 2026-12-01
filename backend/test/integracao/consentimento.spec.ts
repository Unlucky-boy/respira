import { Ambiente, bearer, consentir, criarAmbiente, SEM_RISCO } from './ambiente';

describe('US-02 e US-08 · consentimento antes de qualquer coleta', () => {
  let amb: Ambiente;
  beforeAll(async () => (amb = await criarAmbiente()));
  afterAll(() => amb.fechar());

  it('o termo vigente é público e traz o aviso de não diagnóstico', async () => {
    const { body } = await amb.http.get('/consentimentos/termo').expect(200);
    expect(body.versao).toBe('2026.1');
    expect(body.paragrafos.join(' ')).toContain('não faz diagnóstico');
  });

  it('sem consentimento, a triagem é recusada e NADA é gravado', async () => {
    const token = await amb.entrar('2026100001');
    const { body } = await amb.http
      .post('/triagens')
      .set(bearer(token))
      .send(SEM_RISCO)
      .expect(403);
    expect(body.erro).toBe('CONSENTIMENTO_AUSENTE');
    const [{ total }] = await amb.sql<{ total: string }>(
      `SELECT count(*) AS total FROM sessao_triagem s JOIN usuario u ON u.id = s.usuario_id
        WHERE u.id_institucional = '2026100001'`,
    );
    expect(Number(total)).toBe(0);
  });

  it('aceite registra versão do termo e horário, e fica na trilha de auditoria', async () => {
    const token = await amb.entrar('2026100002');
    const { body } = await amb.http
      .post('/consentimentos')
      .set(bearer(token))
      .send({ versaoTermo: '2026.1' })
      .expect(201);
    expect(body).toMatchObject({ versaoTermo: '2026.1', revogadoEm: null });
    const auditoria = await amb.sql(
      `SELECT 1 FROM audit_log WHERE acao = 'CONSENTIMENTO_ACEITO' AND entidade_id = $1`,
      [body.id],
    );
    expect(auditoria).toHaveLength(1);
  });

  it('não aceita termo desatualizado nem dois consentimentos ativos', async () => {
    const token = await amb.entrar('2026100003');
    await amb.http
      .post('/consentimentos')
      .set(bearer(token))
      .send({ versaoTermo: '2025.1' })
      .expect(409);
    await consentir(amb, token);
    const { body } = await amb.http
      .post('/consentimentos')
      .set(bearer(token))
      .send({ versaoTermo: '2026.1' })
      .expect(409);
    expect(body.erro).toBe('CONSENTIMENTO_JA_ATIVO');
  });

  it('revogação bloqueia novas coletas imediatamente', async () => {
    const token = await amb.entrar('2026100004');
    await consentir(amb, token);
    await amb.http.post('/triagens').set(bearer(token)).send(SEM_RISCO).expect(201);
    const { body } = await amb.http
      .post('/consentimentos/revogacao')
      .set(bearer(token))
      .expect(200);
    expect(body.revogadoEm).not.toBeNull();
    await amb.http.post('/triagens').set(bearer(token)).send(SEM_RISCO).expect(403);
    const situacao = await amb.http.get('/consentimentos/meu').set(bearer(token)).expect(200);
    expect(situacao.body.ativo).toBe(false);
  });

  it('após revogar, o estudante pode consentir de novo', async () => {
    const token = await amb.entrar('2026100004');
    await consentir(amb, token);
    await amb.http.post('/triagens').set(bearer(token)).send(SEM_RISCO).expect(201);
  });

  it('revogar sem consentimento ativo é um erro claro', async () => {
    const token = await amb.entrar('2026100005');
    const { body } = await amb.http
      .post('/consentimentos/revogacao')
      .set(bearer(token))
      .expect(403);
    expect(body.erro).toBe('CONSENTIMENTO_AUSENTE');
  });
});
