import { useCallback, useEffect, useState } from 'react';
import { ErroDaApi } from '../servicos/cliente-http';

export type EstadoDaRequisicao<T> =
  | { fase: 'carregando'; lento: boolean }
  | { fase: 'erro'; erro: ErroDaApi }
  | { fase: 'pronto'; dados: T };

/** Depois disso avisamos que o servidor gratuito pode estar acordando (~1 min). */
export const LIMITE_LENTO_MS = 4000;

function comoErroDaApi(erro: unknown): ErroDaApi {
  if (erro instanceof ErroDaApi) return erro;
  return new ErroDaApi('ERRO_INESPERADO', 'Algo deu errado. Tente de novo.', 0);
}

/** Estados de carregamento, lentidão (Render hibernando), erro e sucesso para uma chamada. */
export function useRequisicao<T>(carregar: () => Promise<T>): {
  estado: EstadoDaRequisicao<T>;
  recarregar: () => void;
} {
  const [estado, setEstado] = useState<EstadoDaRequisicao<T>>({ fase: 'carregando', lento: false });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    setEstado({ fase: 'carregando', lento: false });
    const temporizador = setTimeout(
      () => ativo && setEstado({ fase: 'carregando', lento: true }),
      LIMITE_LENTO_MS,
    );
    carregar()
      .then((dados) => ativo && setEstado({ fase: 'pronto', dados }))
      .catch((erro) => ativo && setEstado({ fase: 'erro', erro: comoErroDaApi(erro) }))
      .finally(() => clearTimeout(temporizador));
    return () => {
      ativo = false;
      clearTimeout(temporizador);
    };
  }, [carregar, tentativa]);

  const recarregar = useCallback(() => setTentativa((n) => n + 1), []);
  return { estado, recarregar };
}
