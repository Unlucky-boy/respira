import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Carregando } from '../src/componentes/Estados';
import { Fila } from '../src/paginas/Fila';
import { Resultado } from '../src/paginas/Resultado';
import { Triagem } from '../src/paginas/Triagem';
import { respira } from '../src/servicos/respira';
import type { ResultadoDaTriagem } from '../src/servicos/tipos';
import { ESCALAS, FILA } from './dados';

const RESULTADO_CRISE: ResultadoDaTriagem = {
  sessaoId: 's',
  enviadaEm: '2026-12-01T12:00:00Z',
  aviso: 'Este resultado é uma triagem, não um diagnóstico.',
  resultados: [
    { codigo: 'PHQ-9', escore: 2, faixa: 'MINIMO', rotulo: 'Mínimo', mensagem: 'Poucos sintomas.' },
  ],
  proximoPasso: { tipo: 'CRISE', mensagem: 'A equipe de psicologia já foi avisada.' },
};

function rotas(inicial: string) {
  return render(
    <MemoryRouter
      initialEntries={[inicial]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Routes>
        <Route path="/triagem" element={<Triagem />} />
        <Route path="/resultado" element={<Resultado />} />
        <Route path="/fila" element={<Fila />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('telas', () => {
  afterEach(() => vi.restoreAllMocks());

  it('triagem: responde as 16 perguntas só pelo teclado e chega ao resultado de crise', async () => {
    vi.spyOn(respira, 'buscarEscalas').mockResolvedValue(ESCALAS);
    const envio = vi.spyOn(respira, 'enviarTriagem').mockResolvedValue(RESULTADO_CRISE);
    const usuario = userEvent.setup();
    rotas('/triagem');
    for (let i = 0; i < 16; i++) {
      const pergunta = await screen.findByRole('group');
      within(pergunta).getAllByRole('radio')[0].focus();
      await usuario.keyboard(' ');
      await usuario.keyboard('{Enter}');
    }
    expect(envio).toHaveBeenCalledWith([
      { escala: 'PHQ-9', itens: new Array(9).fill(0) },
      { escala: 'GAD-7', itens: new Array(7).fill(0) },
    ]);
    expect(
      await screen.findByRole('heading', { name: /não precisa passar por isso sozinho/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'CVV 188' })).toHaveAttribute('href', 'tel:188');
    expect(screen.getByText(/não um diagnóstico/)).toBeInTheDocument();
  });

  it('triagem: não deixa avançar sem responder', async () => {
    vi.spyOn(respira, 'buscarEscalas').mockResolvedValue(ESCALAS);
    rotas('/triagem');
    expect(await screen.findByRole('button', { name: 'Próxima' })).toBeDisabled();
    expect(screen.getByRole('progressbar', { name: 'Progresso da triagem' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
  });

  it('fila: crise primeiro; registrar contato tira o caso da lista', async () => {
    vi.spyOn(respira, 'listarFila').mockResolvedValue(FILA);
    const registro = vi
      .spyOn(respira, 'registrarContato')
      .mockResolvedValue({ status: 'CONTATO_REALIZADO' });
    const usuario = userEvent.setup();
    rotas('/fila');
    const casos = await screen.findAllByRole('article');
    expect(within(casos[0]).getByText('Alerta de crise')).toBeInTheDocument();
    await usuario.click(within(casos[0]).getByRole('button', { name: 'Registrar contato' }));
    await usuario.type(
      screen.getByLabelText(/Como foi o contato com Carla/),
      'Ligação feita, consulta marcada.',
    );
    await usuario.click(screen.getByRole('button', { name: 'Salvar contato' }));
    expect(registro).toHaveBeenCalledWith('a', 'Ligação feita, consulta marcada.');
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('fila vazia convida a esperar novos casos, em vez de mostrar uma tela em branco', async () => {
    vi.spyOn(respira, 'listarFila').mockResolvedValue([]);
    rotas('/fila');
    expect(await screen.findByText(/Nenhum caso aguardando contato/)).toBeInTheDocument();
  });

  it('carregamento lento explica que o servidor gratuito está acordando', () => {
    render(<Carregando lento />);
    expect(screen.getByRole('status')).toHaveTextContent(/até um minuto para acordar/);
  });
});
