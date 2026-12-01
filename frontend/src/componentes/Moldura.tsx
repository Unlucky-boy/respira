import { ReactNode } from 'react';
import { Link, NavLink, Navigate } from 'react-router-dom';
import { useSessao } from '../sessao/SessaoContext';
import type { Papel } from '../servicos/tipos';
import { Enso } from './Enso';

function Navegacao() {
  const { usuario, sair } = useSessao();
  if (!usuario) return <NavLink to="/entrar">Entrar</NavLink>;
  return (
    <nav className="navegacao" aria-label="Principal">
      {usuario.papel === 'ESTUDANTE' ? (
        <>
          <NavLink to="/triagem">Triagem</NavLink>
          <NavLink to="/privacidade">Privacidade</NavLink>
        </>
      ) : (
        <NavLink to="/fila">Fila</NavLink>
      )}
      <button type="button" className="botao-texto" onClick={sair}>
        Sair
      </button>
    </nav>
  );
}

export function Moldura({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="cabecalho">
        <Link to="/" className="marca">
          <Enso progresso={0.94} tamanho={30} rotulo="" />
          Respira
        </Link>
        <Navegacao />
      </header>
      <main id="conteudo">{children}</main>
      <footer className="rodape">
        <span>Triagem e encaminhamento, nunca diagnóstico.</span>
        <span>
          Precisa de ajuda agora? <a href="tel:188">CVV 188</a>, 24 horas.
        </span>
      </footer>
    </>
  );
}

export function RotaProtegida({ papel, children }: { papel: Papel; children: ReactNode }) {
  const { usuario } = useSessao();
  if (!usuario) return <Navigate to="/entrar" replace />;
  if (usuario.papel !== papel) return <Navigate to="/" replace />;
  return <>{children}</>;
}
