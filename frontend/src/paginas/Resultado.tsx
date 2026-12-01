import { Link, Navigate, useLocation } from 'react-router-dom';
import { AjudaImediata, AvisoNaoDiagnostico } from '../componentes/Estados';
import type { ResultadoDaTriagem } from '../servicos/tipos';

const NOMES: Record<string, string> = {
  'PHQ-9': 'Sintomas depressivos',
  'GAD-7': 'Sintomas de ansiedade',
};

function BlocoDeCrise({ mensagem }: { mensagem: string }) {
  return (
    <section className="crise" aria-labelledby="titulo-crise">
      <h2 id="titulo-crise">Você não precisa passar por isso sozinho(a)</h2>
      <p>{mensagem}</p>
      <AjudaImediata />
    </section>
  );
}

/** US-04: resultado em faixas, com aviso de não diagnóstico e próximo passo. */
export function Resultado() {
  const resultado = useLocation().state as ResultadoDaTriagem | null;
  if (!resultado) return <Navigate to="/privacidade" replace />;
  const { proximoPasso } = resultado;
  return (
    <div className="pagina">
      <h1>Seu resultado</h1>
      {proximoPasso.tipo === 'CRISE' && <BlocoDeCrise mensagem={proximoPasso.mensagem} />}
      <AvisoNaoDiagnostico texto={resultado.aviso} />
      {resultado.resultados.map((r) => (
        <section className="bloco" key={r.codigo}>
          <h2 className="pequeno apoio" style={{ fontFamily: 'var(--sans)', fontSize: '0.95rem' }}>
            {NOMES[r.codigo] ?? r.codigo} ({r.codigo})
          </h2>
          <p className="faixa">Nível {r.rotulo.toLowerCase()}</p>
          <p className="escore">Pontuação {r.escore}</p>
          <p>{r.mensagem}</p>
        </section>
      ))}
      {proximoPasso.tipo !== 'CRISE' && (
        <section className="bloco">
          <h2>Próximo passo</h2>
          <p>{proximoPasso.mensagem}</p>
        </section>
      )}
      <div className="acoes">
        <Link to="/privacidade">Ver minhas triagens e privacidade</Link>
      </div>
    </div>
  );
}
