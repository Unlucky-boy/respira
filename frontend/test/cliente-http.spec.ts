import { ErroDaApi, requisitar } from '../src/servicos/cliente-http';

describe('cliente HTTP (única camada que fala com a API)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('converte o corpo de erro da API em ErroDaApi com código estável', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ erro: 'CONSENTIMENTO_AUSENTE', mensagem: 'Aceite o termo.' }),
            { status: 403 },
          ),
        ),
    );
    const falha = await requisitar('/triagens').catch((e) => e);
    expect(falha).toBeInstanceOf(ErroDaApi);
    expect(falha).toMatchObject({
      codigo: 'CONSENTIMENTO_AUSENTE',
      message: 'Aceite o termo.',
      status: 403,
    });
  });

  it('falha de rede vira mensagem clara, sem detalhes técnicos', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(requisitar('/health')).rejects.toMatchObject({ codigo: 'SEM_CONEXAO' });
  });

  it('aceita status de erro que ainda trazem corpo útil (503 do /health)', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ api: 'ok', banco: 'indisponivel' }), { status: 503 }),
        ),
    );
    await expect(requisitar('/health', { aceitarStatus: [503] })).resolves.toMatchObject({
      banco: 'indisponivel',
    });
  });
});
