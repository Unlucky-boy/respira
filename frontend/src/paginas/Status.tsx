import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Carregando, MensagemDeErro } from '../componentes/Estados';
import { formatarDataHora } from '../formatar';
import { useRequisicao } from '../hooks/useRequisicao';
import { respira } from '../servicos/respira';

/** Esqueleto ambulante (etapa 2): Vercel → API no Render → SELECT 1 no Neon. */
export function Status() {
  const { estado, recarregar } = useRequisicao(useCallback(() => respira.verificarSaude(), []));
  return (
    <div className="pagina">
      <h1>Status do sistema</h1>
      {estado.fase === 'carregando' && (
        <Carregando lento={estado.lento} texto="Consultando a API…" />
      )}
      {estado.fase === 'erro' && <MensagemDeErro erro={estado.erro} aoTentarDeNovo={recarregar} />}
      {estado.fase === 'pronto' && (
        <>
          <p className="status-linha" role="status">
            API OK · Banco {estado.dados.banco === 'ok' ? 'OK' : 'indisponível'}
          </p>
          <p className="apoio">Verificado em {formatarDataHora(estado.dados.verificadoEm)}.</p>
          <button type="button" className="botao-texto" onClick={recarregar}>
            Verificar de novo
          </button>
        </>
      )}
      <p>
        <Link to="/entrar">Ir para o Respira</Link>
      </p>
    </div>
  );
}
