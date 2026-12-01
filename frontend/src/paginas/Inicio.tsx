import { useCallback } from 'react';
import { Navigate } from 'react-router-dom';
import { Carregando, MensagemDeErro } from '../componentes/Estados';
import { useRequisicao } from '../hooks/useRequisicao';
import { respira } from '../servicos/respira';

/** Decide o primeiro passo do estudante: sem consentimento ativo, nada de triagem (US-02). */
export function Inicio() {
  const { estado, recarregar } = useRequisicao(
    useCallback(() => respira.consultarConsentimento(), []),
  );
  if (estado.fase === 'pronto') {
    return <Navigate to={estado.dados.ativo ? '/triagem' : '/consentimento'} replace />;
  }
  return (
    <div className="pagina">
      {estado.fase === 'carregando' && <Carregando lento={estado.lento} />}
      {estado.fase === 'erro' && <MensagemDeErro erro={estado.erro} aoTentarDeNovo={recarregar} />}
    </div>
  );
}
