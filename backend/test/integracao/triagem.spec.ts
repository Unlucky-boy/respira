import { Ambiente, bearer, consentir, criarAmbiente, MODERADO, SEM_RISCO } from './ambiente';

describe('US-03 e US-04 · triagem guiada e resultado com próximo passo', () => {
  let amb: Ambiente;
  let token: string;
  beforeAll(async () => {
    amb = await criarAmbiente();
    token = await amb.entrar('2026100001');
    await consentir(amb, token);
  });
  afterAll(() => amb.fechar());

  it('entrega as escalas vigentes com itens e opções para o formulário', async () => {
    const { body } = await amb.http.get('/triagens/escalas').set(bearer(token)).expect(200);
    expect(body.map((e: { codigo: string }) => e.codigo)).toEqual(['PHQ-9', 'GAD-7']);
    expect(body[0].itens).toHaveLength(9);
    expect(body[1].itens).toHaveLength(7);
    expect(body[0].opcoes).toHaveLength(4);
  });

  it('devolve escore, faixa, aviso de não diagnóstico e próximo passo', async () => {
    const { body } = await amb.http
      .post('/triagens')
      .set(bearer(token))
      .send(SEM_RISCO)
      .expect(201);
    expect(body.aviso).toMatch(/não um diagnóstico/);
    expect(body.resultados).toEqual([
      expect.objectContaining({ codigo: 'PHQ-9', escore: 3, faixa: 'MINIMO', versaoEscala: 1 }),
      expect.objectContaining({ codigo: 'GAD-7', escore: 1, faixa: 'MINIMO', versaoEscala: 1 }),
    ]);
    expect(body.proximoPasso.tipo).toBe('AUTOCUIDADO');
  });

  it('faixa moderada gera encaminhamento para a fila', async () => {
    const { body } = await amb.http.post('/triagens').set(bearer(token)).send(MODERADO).expect(201);
    expect(body.proximoPasso.tipo).toBe('FILA_DE_ATENDIMENTO');
    const fila = await amb.sql(`SELECT prioridade FROM encaminhamento WHERE sessao_id = $1`, [
      body.sessaoId,
    ]);
    expect(fila).toEqual([{ prioridade: 40 }]);
  });

  it('o resultado não usa linguagem de diagnóstico', async () => {
    const { body } = await amb.http.post('/triagens').set(bearer(token)).send(MODERADO).expect(201);
    const textos = JSON.stringify(body).toLowerCase();
    expect(textos).not.toMatch(/você tem depressão|você tem ansiedade|diagnosticad/);
  });

  it('o histórico mostra as triagens do próprio estudante, mais recente primeiro', async () => {
    const { body } = await amb.http.get('/triagens/minhas').set(bearer(token)).expect(200);
    expect(body.length).toBeGreaterThanOrEqual(2);
    expect(body[0].proximoPasso).toBe('FILA_DE_ATENDIMENTO');
  });

  it('formato inválido retorna 400 com detalhes', async () => {
    const { body } = await amb.http
      .post('/triagens')
      .set(bearer(token))
      .send({ respostas: [{ escala: 'PHQ-9', itens: [7] }] })
      .expect(400);
    expect(body.erro).toBe('ENTRADA_INVALIDA');
  });

  it('quantidade errada de itens ou escala faltando retorna 422 e nada é gravado', async () => {
    const [{ antes }] = await amb.sql<{ antes: string }>(
      'SELECT count(*) AS antes FROM sessao_triagem',
    );
    await amb.http
      .post('/triagens')
      .set(bearer(token))
      .send({ respostas: [{ escala: 'PHQ-9', itens: [0, 0, 0] }, SEM_RISCO.respostas[1]] })
      .expect(422);
    await amb.http
      .post('/triagens')
      .set(bearer(token))
      .send({ respostas: [SEM_RISCO.respostas[0]] })
      .expect(422);
    const [{ depois }] = await amb.sql<{ depois: string }>(
      'SELECT count(*) AS depois FROM sessao_triagem',
    );
    expect(depois).toBe(antes);
  });

  it('exige autenticação e perfil de estudante', async () => {
    await amb.http.post('/triagens').send(SEM_RISCO).expect(401);
    const psicologa = await amb.entrar('psi.helena');
    await amb.http.post('/triagens').set(bearer(psicologa)).send(SEM_RISCO).expect(403);
    await amb.http.post('/triagens').set(bearer('token-falso')).send(SEM_RISCO).expect(401);
  });
});
