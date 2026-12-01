import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { definirAoExpirar, definirToken } from '../servicos/cliente-http';
import { respira } from '../servicos/respira';
import type { Usuario } from '../servicos/tipos';

interface Sessao {
  usuario: Usuario | null;
  entrar: (idInstitucional: string) => Promise<Usuario>;
  sair: () => void;
}

const CHAVE = 'respira.sessao';
const SessaoContext = createContext<Sessao | null>(null);

/** sessionStorage: a sessão some ao fechar a aba (computador compartilhado de laboratório). */
function lerSessaoSalva(): { token: string; usuario: Usuario } | null {
  try {
    const salvo = sessionStorage.getItem(CHAVE);
    return salvo ? JSON.parse(salvo) : null;
  } catch {
    return null;
  }
}

function salvarSessao(valor: { token: string; usuario: Usuario } | null): void {
  try {
    if (valor) sessionStorage.setItem(CHAVE, JSON.stringify(valor));
    else sessionStorage.removeItem(CHAVE);
  } catch {
    // Sem storage (modo privado restrito): a sessão vale só enquanto a página estiver aberta.
  }
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const salvo = lerSessaoSalva();
    definirToken(salvo?.token ?? null);
    return salvo?.usuario ?? null;
  });

  const sair = useCallback(() => {
    definirToken(null);
    salvarSessao(null);
    setUsuario(null);
  }, []);

  useEffect(() => definirAoExpirar(sair), [sair]);

  const entrar = useCallback(async (idInstitucional: string) => {
    const sessao = await respira.entrarComoDemo(idInstitucional);
    definirToken(sessao.token);
    salvarSessao(sessao);
    setUsuario(sessao.usuario);
    return sessao.usuario;
  }, []);

  const valor = useMemo(() => ({ usuario, entrar, sair }), [usuario, entrar, sair]);
  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}

export function useSessao(): Sessao {
  const sessao = useContext(SessaoContext);
  if (!sessao) throw new Error('useSessao precisa estar dentro de <SessaoProvider>.');
  return sessao;
}
