import { FormEvent, useCallback, useState } from 'react';
import { Carregando, MensagemDeErro } from '../componentes/Estados';
import { formatarDataHora, formatarHora } from '../formatar';
import { useRequisicao } from '../hooks/useRequisicao';
import { ErroDaApi } from '../servicos/cliente-http';
import { respira } from '../servicos/respira';
import type { CasoNaFila } from '../servicos/tipos';

function RegistroDeContato({
  caso,
  aoRegistrar,
}: {
  caso: CasoNaFila;
  aoRegistrar: (id: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState<ErroDaApi | null>(null);
  const idCampo = `observacao-${caso.id}`;

  async function salvar(evento: FormEvent) {
    evento.preventDefault();
    try {
      await respira.registrarContato(caso.id, observacao.trim());
      aoRegistrar(caso.id);
    } catch (falha) {
      setErro(falha as ErroDaApi);
    }
  }

  if (!aberto) {
    return (
      <button type="button" className="botao botao-secundario" onClick={() => setAberto(true)}>
        Registrar contato
      </button>
    );
  }
  return (
    <form onSubmit={salvar}>
      <div className="campo">
        <label htmlFor={idCampo}>Como foi o contato com {caso.estudante.nome.split(' ')[0]}?</label>
        <textarea
          id={idCampo}
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
          required
          minLength={3}
        />
      </div>
      {erro && <MensagemDeErro erro={erro} />}
      <div className="acoes">
        <button type="submit" className="botao" disabled={observacao.trim().length < 3}>
          Salvar contato
        </button>
        <button type="button" className="botao-texto" onClick={() => setAberto(false)}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Caso({ caso, aoRegistrar }: { caso: CasoNaFila; aoRegistrar: (id: string) => void }) {
  const { alerta, estudante } = caso;
  return (
    <article
      className={alerta ? 'caso caso-crise' : 'caso'}
      aria-label={`Caso de ${estudante.nome}`}
    >
      <div className="caso-topo">
        <h2 style={{ fontSize: '1.2rem', margin: 0 }}>{estudante.nome}</h2>
        {alerta && <span className="rotulo-crise">Alerta de crise</span>}
      </div>
      <p className="apoio pequeno" style={{ margin: 0 }}>
        {estudante.curso}, {estudante.periodo}º período. {estudante.email}
      </p>
      <div className="resultados-caso">
        {caso.resultados.map((r) => (
          <span key={r.escala}>
            {r.escala}: <strong>{r.rotulo.toLowerCase()}</strong> ({r.escore})
          </span>
        ))}
      </div>
      <p className="pequeno" style={{ marginBottom: '0.75rem' }}>
        Na fila desde {formatarDataHora(caso.criadoEm)}.
        {alerta && ` Alerta criado às ${formatarHora(alerta.criadoEm)}; `}
        {alerta &&
          (alerta.notificadoEm
            ? `equipe notificada às ${formatarHora(alerta.notificadoEm)}.`
            : 'notificação ainda pendente.')}
      </p>
      <RegistroDeContato caso={caso} aoRegistrar={aoRegistrar} />
    </article>
  );
}

/** US-06: fila por severidade, crise sempre no topo, com registro do contato feito. */
export function Fila() {
  const { estado, recarregar } = useRequisicao(useCallback(() => respira.listarFila(), []));
  const [registrados, setRegistrados] = useState<string[]>([]);
  const casos =
    estado.fase === 'pronto' ? estado.dados.filter((c) => !registrados.includes(c.id)) : [];
  return (
    <div className="pagina pagina-larga">
      <h1>Fila de atendimento</h1>
      <p className="apoio">
        Ordenada por prioridade. Casos com alerta de crise ficam sempre no topo.
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {registrados.length > 0 && `Contato registrado. ${casos.length} casos restantes na fila.`}
      </p>
      {estado.fase === 'carregando' && <Carregando lento={estado.lento} />}
      {estado.fase === 'erro' && <MensagemDeErro erro={estado.erro} aoTentarDeNovo={recarregar} />}
      {estado.fase === 'pronto' && casos.length === 0 && (
        <p>
          Nenhum caso aguardando contato. Novos casos aparecem aqui assim que a triagem é enviada.
        </p>
      )}
      {casos.map((caso) => (
        <Caso key={caso.id} caso={caso} aoRegistrar={(id) => setRegistrados((r) => [...r, id])} />
      ))}
      {estado.fase === 'pronto' && (
        <button type="button" className="botao-texto" onClick={recarregar}>
          Atualizar fila
        </button>
      )}
    </div>
  );
}
