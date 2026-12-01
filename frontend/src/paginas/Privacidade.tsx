import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Carregando, MensagemDeErro } from '../componentes/Estados';
import { formatarDataHora, descreverPasso } from '../formatar';
import { useRequisicao } from '../hooks/useRequisicao';
import { ErroDaApi } from '../servicos/cliente-http';
import { respira } from '../servicos/respira';
import type { SituacaoDoConsentimento } from '../servicos/tipos';

function Revogacao({
  situacao,
  aoRevogar,
}: {
  situacao: SituacaoDoConsentimento;
  aoRevogar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<ErroDaApi | null>(null);
  if (!situacao.ativo || !situacao.consentimento) {
    return (
      <p>
        Você não tem consentimento ativo, então nenhuma resposta nova é coletada.{' '}
        <Link to="/consentimento">Ler o termo</Link>
      </p>
    );
  }
  async function revogar() {
    try {
      await respira.revogarConsentimento();
      aoRevogar();
    } catch (falha) {
      setErro(falha as ErroDaApi);
    }
  }
  return (
    <>
      <p>Consentimento ativo desde {formatarDataHora(situacao.consentimento.aceitoEm)}.</p>
      {erro && <MensagemDeErro erro={erro} />}
      {confirmando ? (
        <div className="acoes" role="group" aria-label="Confirmar revogação">
          <p style={{ margin: 0 }}>
            Depois de revogar, nenhuma resposta nova é coletada. Confirma?
          </p>
          <button type="button" className="botao" onClick={revogar}>
            Sim, revogar consentimento
          </button>
          <button
            type="button"
            className="botao botao-secundario"
            onClick={() => setConfirmando(false)}
          >
            Cancelar
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="botao botao-secundario"
          onClick={() => setConfirmando(true)}
        >
          Revogar consentimento
        </button>
      )}
    </>
  );
}

function carregarPrivacidade() {
  return Promise.all([respira.consultarConsentimento(), respira.listarHistorico()]);
}

/** US-08 (revogar a qualquer momento) e histórico das triagens do próprio estudante. */
export function Privacidade() {
  const { estado, recarregar } = useRequisicao(useCallback(carregarPrivacidade, []));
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
  const [situacao, historico] = estado.dados;
  return (
    <div className="pagina">
      <h1>Privacidade</h1>
      <h2>Consentimento</h2>
      <Revogacao situacao={situacao} aoRevogar={recarregar} />
      <h2 style={{ marginTop: '2.5rem' }}>Suas triagens</h2>
      {historico.length === 0 && (
        <p className="apoio">
          Você ainda não respondeu nenhuma triagem. <Link to="/inicio">Começar agora</Link>
        </p>
      )}
      {historico.map((triagem) => (
        <section className="bloco" key={triagem.sessaoId}>
          <h3>{formatarDataHora(triagem.enviadaEm)}</h3>
          <p style={{ margin: 0 }}>
            {triagem.resultados
              .map((r) => `${r.escala}: ${r.rotulo.toLowerCase()} (${r.escore})`)
              .join('; ')}
          </p>
          <p className="apoio pequeno" style={{ margin: 0 }}>
            {descreverPasso(triagem.proximoPasso)}
          </p>
        </section>
      ))}
    </div>
  );
}
