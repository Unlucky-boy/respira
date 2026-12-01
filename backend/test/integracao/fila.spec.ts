import { randomUUID } from 'node:crypto';
import {
  Ambiente,
  bearer,
  COM_RISCO,
  consentir,
  criarAmbiente,
  GRAVE_SEM_RISCO,
  MODERADO,
  SEM_RISCO,
} from './ambiente';

describe('US-06 · fila por severidade e registro de contato', () => {
  let amb: Ambiente;
  let psicologa: string;

  async function triar(idInstitucional: string, respostas: object): Promise<void> {
    const token = await amb.entrar(idInstitucional);
    await consentir(amb, token);
    await amb.http.post('/triagens').set(bearer(token)).send(respostas).expect(201);
  }

  beforeAll(async () => {
    amb = await criarAmbiente();
    psicologa = await amb.entrar('psi.helena');
    await triar('2026100001', MODERADO); // chega primeiro, prioridade 40
    await triar('2026100002', GRAVE_SEM_RISCO); // prioridade 80
    await triar('2026100004', SEM_RISCO); // não entra na fila
    await triar('2026100003', COM_RISCO); // chega por último, mas é crise
  });
  afterAll(() => amb.fechar());

  it('ordena por prioridade: crise no topo mesmo chegando por último', async () => {
    const { body } = await amb.http.get('/encaminhamentos/fila').set(bearer(psicologa)).expect(200);
    expect(body.map((caso: { prioridade: number }) => caso.prioridade)).toEqual([100, 80, 40]);
    expect(body[0].alerta.status).toBe('ABERTO');
    expect(body[0].estudante.nome).toContain('Carla');
    expect(body[1].alerta).toBeNull();
  });

  it('cada caso traz as faixas das duas escalas para apoiar a priorização', async () => {
    const { body } = await amb.http.get('/encaminhamentos/fila').set(bearer(psicologa)).expect(200);
    expect(body[1].resultados).toEqual([
      expect.objectContaining({ escala: 'PHQ-9', faixa: 'GRAVE' }),
      expect.objectContaining({ escala: 'GAD-7', faixa: 'GRAVE' }),
    ]);
  });

  it('estudante não acessa a fila (dado individual só para a psicologia)', async () => {
    const estudante = await amb.entrar('2026100001');
    await amb.http.get('/encaminhamentos/fila').set(bearer(estudante)).expect(403);
  });

  it('toda consulta à fila fica na trilha de auditoria', async () => {
    const registros = await amb.sql(`SELECT 1 FROM audit_log WHERE acao = 'FILA_CONSULTADA'`);
    expect(registros.length).toBeGreaterThanOrEqual(2);
  });

  it('registrar contato tira o caso da fila e fecha o alerta com horário e responsável', async () => {
    const { body: fila } = await amb.http.get('/encaminhamentos/fila').set(bearer(psicologa));
    const crise = fila[0];
    const { body } = await amb.http
      .post(`/encaminhamentos/${crise.id}/contato`)
      .set(bearer(psicologa))
      .send({ observacao: 'Contato por telefone; atendimento agendado.' })
      .expect(200);
    expect(body.status).toBe('CONTATO_REALIZADO');
    const [alerta] = await amb.sql<{ status: string; contato_registrado_em: Date }>(
      'SELECT status, contato_registrado_em FROM alerta_crise WHERE id = $1',
      [crise.alerta.id],
    );
    expect(alerta.status).toBe('CONTATO_REGISTRADO');
    expect(alerta.contato_registrado_em).not.toBeNull();
    const { body: depois } = await amb.http.get('/encaminhamentos/fila').set(bearer(psicologa));
    expect(depois.map((c: { prioridade: number }) => c.prioridade)).toEqual([80, 40]);
  });

  it('não registra contato duas vezes, nem em caso inexistente, nem com id malformado', async () => {
    const [{ id }] = await amb.sql<{ id: string }>(
      `SELECT id FROM encaminhamento WHERE status = 'CONTATO_REALIZADO'`,
    );
    const contato = { observacao: 'De novo' };
    const url = (alvo: string) => `/encaminhamentos/${alvo}/contato`;
    await amb.http.post(url(id)).set(bearer(psicologa)).send(contato).expect(409);
    await amb.http.post(url(randomUUID())).set(bearer(psicologa)).send(contato).expect(404);
    await amb.http.post(url('abc')).set(bearer(psicologa)).send(contato).expect(400);
  });

  it('exige observação do contato', async () => {
    const [{ id }] = await amb.sql<{ id: string }>(
      `SELECT id FROM encaminhamento WHERE status = 'NA_FILA' LIMIT 1`,
    );
    await amb.http
      .post(`/encaminhamentos/${id}/contato`)
      .set(bearer(psicologa))
      .send({})
      .expect(400);
  });
});
