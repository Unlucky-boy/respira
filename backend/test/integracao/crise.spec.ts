import { AuditLogger } from '../../src/auditoria/audit-logger';
import { NotificacaoWorker } from '../../src/crise/notificacao.worker';
import { Ambiente, bearer, COM_RISCO, consentir, criarAmbiente } from './ambiente';

describe('US-05 · o alerta de crise não se perde (ADR-002, cenário 1)', () => {
  let amb: Ambiente;
  let token: string;
  let worker: NotificacaoWorker;
  beforeAll(async () => {
    amb = await criarAmbiente();
    worker = amb.app.get(NotificacaoWorker);
    token = await amb.entrar('2026100003');
    await consentir(amb, token);
  });
  afterAll(() => amb.fechar());
  afterEach(() => jest.restoreAllMocks());

  it('item 9 >= 1 grava resposta, alerta e outbox juntos, com prioridade máxima', async () => {
    const { body } = await amb.http
      .post('/triagens')
      .set(bearer(token))
      .send(COM_RISCO)
      .expect(201);
    expect(body.proximoPasso.tipo).toBe('CRISE');
    expect(JSON.stringify(body.resultados)).not.toMatch(/poucos sintomas/);
    const [alerta] = await amb.sql<{ id: string; status: string }>(
      'SELECT id, status FROM alerta_crise WHERE sessao_id = $1',
      [body.sessaoId],
    );
    expect(alerta.status).toBe('ABERTO');
    const outbox = await amb.sql(`SELECT 1 FROM outbox WHERE payload->>'alertaId' = $1`, [
      alerta.id,
    ]);
    expect(outbox).toHaveLength(1);
    const [fila] = await amb.sql<{ prioridade: number }>(
      'SELECT prioridade FROM encaminhamento WHERE sessao_id = $1',
      [body.sessaoId],
    );
    expect(fila.prioridade).toBe(100);
  });

  it('a mensagem da outbox não carrega dado sensível, só identificadores do caso', async () => {
    const mensagens = await amb.sql<{ payload: Record<string, string> }>(
      'SELECT payload FROM outbox',
    );
    expect(Object.keys(mensagens[0].payload).sort()).toEqual(['alertaId', 'sessaoId']);
  });

  it('com o provedor fora do ar, o alerta permanece e a outbox agenda nova tentativa', async () => {
    amb.provedor.foraDoAr = true;
    expect(await worker.processarLote()).toBe(0);
    const [mensagem] = await amb.sql<{ tentativas: number; ultimo_erro: string; enviado_em: null }>(
      'SELECT tentativas, ultimo_erro, enviado_em FROM outbox',
    );
    expect(mensagem).toMatchObject({
      tentativas: 1,
      ultimo_erro: 'SMS fora do ar',
      enviado_em: null,
    });
    const alertas = await amb.sql<{ status: string }>('SELECT status FROM alerta_crise');
    expect(alertas).toEqual([{ status: 'ABERTO' }]);
  });

  it('respeita o backoff: não reenvia antes da hora', async () => {
    amb.provedor.foraDoAr = false;
    expect(await worker.processarLote()).toBe(0);
  });

  it('quando o provedor volta, o worker reenvia e o alerta passa a NOTIFICADO com horário', async () => {
    await amb.sql('UPDATE outbox SET proxima_tentativa_em = now()');
    expect(await worker.processarLote()).toBe(1);
    expect(amb.provedor.enviados).toHaveLength(1);
    const [alerta] = await amb.sql<{ status: string; notificado_em: Date | null }>(
      'SELECT status, notificado_em FROM alerta_crise',
    );
    expect(alerta.status).toBe('NOTIFICADO');
    expect(alerta.notificado_em).not.toBeNull();
    expect(await worker.processarLote()).toBe(0);
  });

  it('se qualquer passo da transação falha, nem resposta nem alerta nem outbox ficam gravados', async () => {
    const outro = await amb.entrar('2026100006');
    await consentir(amb, outro);
    const [{ antes }] = await amb.sql<{ antes: string }>(
      'SELECT count(*) AS antes FROM alerta_crise',
    );
    jest
      .spyOn(AuditLogger.prototype, 'registrar')
      .mockRejectedValueOnce(new Error('falha simulada'));
    await amb.http.post('/triagens').set(bearer(outro)).send(COM_RISCO).expect(500);
    const [{ depois }] = await amb.sql<{ depois: string }>(
      'SELECT count(*) AS depois FROM alerta_crise',
    );
    expect(depois).toBe(antes);
    const sessoes = await amb.sql(
      `SELECT 1 FROM sessao_triagem s JOIN usuario u ON u.id = s.usuario_id WHERE u.id_institucional = '2026100006'`,
    );
    expect(sessoes).toHaveLength(0);
  });

  it('contato registrado antes do envio: o horário da notificação ainda é gravado (SLA)', async () => {
    const outro = await amb.entrar('2026100008');
    await consentir(amb, outro);
    await amb.http.post('/triagens').set(bearer(outro)).send(COM_RISCO).expect(201);
    const psicologa = await amb.entrar('psi.helena');
    const { body: fila } = await amb.http.get('/encaminhamentos/fila').set(bearer(psicologa));
    const caso = fila.find((c: { estudante: { nome: string } }) =>
      c.estudante.nome.startsWith('Heitor'),
    );
    await amb.http
      .post(`/encaminhamentos/${caso.id}/contato`)
      .set(bearer(psicologa))
      .send({ observacao: 'Contato antes do e-mail chegar.' })
      .expect(200);
    await worker.processarLote();
    const [alerta] = await amb.sql<{ status: string; notificado_em: Date | null }>(
      'SELECT status, notificado_em FROM alerta_crise WHERE id = $1',
      [caso.alerta.id],
    );
    expect(alerta.status).toBe('CONTATO_REGISTRADO');
    expect(alerta.notificado_em).not.toBeNull();
  });

  it('o caso aparece na fila da psicologia assim que a triagem confirma (meta <= 5 s)', async () => {
    const inicio = Date.now();
    await amb.http.post('/triagens').set(bearer(token)).send(COM_RISCO).expect(201);
    const psicologa = await amb.entrar('psi.helena');
    const { body } = await amb.http.get('/encaminhamentos/fila').set(bearer(psicologa)).expect(200);
    expect(body[0].alerta).not.toBeNull();
    expect(Date.now() - inicio).toBeLessThan(5000);
  });
});
