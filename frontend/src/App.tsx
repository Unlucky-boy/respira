import { Navigate, Route, Routes } from 'react-router-dom';
import { Moldura, RotaProtegida } from './componentes/Moldura';
import { Consentimento } from './paginas/Consentimento';
import { Entrar } from './paginas/Entrar';
import { Fila } from './paginas/Fila';
import { Inicio } from './paginas/Inicio';
import { Privacidade } from './paginas/Privacidade';
import { Resultado } from './paginas/Resultado';
import { Status } from './paginas/Status';
import { Triagem } from './paginas/Triagem';
import { useSessao } from './sessao/SessaoContext';

function Raiz() {
  const { usuario } = useSessao();
  if (!usuario) return <Navigate to="/entrar" replace />;
  return <Navigate to={usuario.papel === 'PSICOLOGIA' ? '/fila' : '/inicio'} replace />;
}

const estudante = (pagina: JSX.Element) => (
  <RotaProtegida papel="ESTUDANTE">{pagina}</RotaProtegida>
);

export function App() {
  return (
    <Moldura>
      <Routes>
        <Route path="/" element={<Raiz />} />
        <Route path="/entrar" element={<Entrar />} />
        <Route path="/status" element={<Status />} />
        <Route path="/inicio" element={estudante(<Inicio />)} />
        <Route path="/consentimento" element={estudante(<Consentimento />)} />
        <Route path="/triagem" element={estudante(<Triagem />)} />
        <Route path="/resultado" element={estudante(<Resultado />)} />
        <Route path="/privacidade" element={estudante(<Privacidade />)} />
        <Route
          path="/fila"
          element={
            <RotaProtegida papel="PSICOLOGIA">
              <Fila />
            </RotaProtegida>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Moldura>
  );
}
