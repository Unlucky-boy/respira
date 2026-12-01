import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AjudaImediata, Carregando, MensagemDeErro } from '../componentes/Estados';
import { useRequisicao } from '../hooks/useRequisicao';
import { ErroDaApi } from '../servicos/cliente-http';
import { respira } from '../servicos/respira';

function Recusado({ aoVoltar }: { aoVoltar: () => void }) {
  return (
    <div className="pagina">
      <h1>Tudo bem.</h1>
      <p>Nenhuma resposta foi registrada. Se mudar de ideia, é só voltar aqui.</p>
      <p>A equipe de psicologia da universidade também atende sem passar pelo Respira.</p>
      <AjudaImediata />
      <div className="acoes">
        <button type="button" className="botao botao-secundario" onClick={aoVoltar}>
          Ler o termo de novo
        </button>
      </div>
    </div>
  );
}

/** US-02: aceitar ou recusar antes de qualquer coleta. Recusar não chama a API. */
export function Consentimento() {
  const navegar = useNavigate();
  const { estado, recarregar } = useRequisicao(useCallback(() => respira.consultarTermo(), []));
  const [recusado, setRecusado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<ErroDaApi | null>(null);

  async function aceitar(versao: string) {
    setEnviando(true);
    try {
      await respira.aceitarTermo(versao);
      navegar('/triagem');
    } catch (falha) {
      const erroDaApi = falha as ErroDaApi;
      if (erroDaApi.codigo === 'CONSENTIMENTO_JA_ATIVO') return navegar('/triagem');
      setErro(erroDaApi);
    } finally {
      setEnviando(false);
    }
  }

  if (recusado) return <Recusado aoVoltar={() => setRecusado(false)} />;
  if (estado.fase !== 'pronto') {
    return (
      <div className="pagina">
        {estado.fase === 'carregando' && <Carregando lento={estado.lento} />}
        {estado.fase === 'erro' && (
          <MensagemDeErro erro={estado.erro} aoTentarDeNovo={recarregar} />
        )}
      </div>
    );
  }
  const termo = estado.dados;
  return (
    <div className="pagina">
      <h1>Antes de começar</h1>
      <h2>{termo.titulo}</h2>
      {termo.paragrafos.map((paragrafo) => (
        <p key={paragrafo}>{paragrafo}</p>
      ))}
      <p className="apoio pequeno">Versão {termo.versao} do termo.</p>
      {erro && <MensagemDeErro erro={erro} />}
      <div className="acoes">
        <button
          type="button"
          className="botao"
          disabled={enviando}
          onClick={() => aceitar(termo.versao)}
        >
          {enviando ? 'Registrando…' : 'Aceito e quero responder'}
        </button>
        <button type="button" className="botao botao-secundario" onClick={() => setRecusado(true)}>
          Não aceito
        </button>
      </div>
    </div>
  );
}
