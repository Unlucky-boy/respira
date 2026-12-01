import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Carregando, MensagemDeErro } from '../componentes/Estados';
import { useRequisicao } from '../hooks/useRequisicao';
import { ErroDaApi } from '../servicos/cliente-http';
import { respira } from '../servicos/respira';
import type { Usuario } from '../servicos/tipos';
import { useSessao } from '../sessao/SessaoContext';

function ListaDePessoas({
  pessoas,
  aoEscolher,
}: {
  pessoas: Usuario[];
  aoEscolher: (u: Usuario) => void;
}) {
  return (
    <ul className="pessoas">
      {pessoas.map((pessoa) => (
        <li key={pessoa.id}>
          <button type="button" className="pessoa" onClick={() => aoEscolher(pessoa)}>
            <span className="pessoa-nome">{pessoa.nome}</span>
            <span className="apoio">{pessoa.curso ?? 'Equipe de psicologia'}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** US-01 simplificada (ADR-004): no lugar do SSO institucional, escolhe-se uma pessoa fictícia. */
export function Entrar() {
  const { entrar } = useSessao();
  const navegar = useNavigate();
  const { estado, recarregar } = useRequisicao(useCallback(() => respira.listarUsuariosDemo(), []));
  const [erroAoEntrar, setErroAoEntrar] = useState<ErroDaApi | null>(null);

  async function escolher(pessoa: Usuario) {
    try {
      const usuario = await entrar(pessoa.idInstitucional);
      navegar(usuario.papel === 'PSICOLOGIA' ? '/fila' : '/inicio');
    } catch (erro) {
      setErroAoEntrar(erro as ErroDaApi);
    }
  }

  return (
    <div className="pagina">
      <h1>Entrar no Respira</h1>
      <p className="apoio">
        Este é um protótipo acadêmico. No sistema real, a entrada é pelo login da universidade.
        Aqui, escolha uma das pessoas fictícias abaixo.
      </p>
      {erroAoEntrar && <MensagemDeErro erro={erroAoEntrar} />}
      {estado.fase === 'carregando' && <Carregando lento={estado.lento} />}
      {estado.fase === 'erro' && <MensagemDeErro erro={estado.erro} aoTentarDeNovo={recarregar} />}
      {estado.fase === 'pronto' && (
        <>
          <h2>Estudantes</h2>
          <ListaDePessoas
            pessoas={estado.dados.filter((u) => u.papel === 'ESTUDANTE')}
            aoEscolher={escolher}
          />
          <h2>Equipe de psicologia</h2>
          <ListaDePessoas
            pessoas={estado.dados.filter((u) => u.papel === 'PSICOLOGIA')}
            aoEscolher={escolher}
          />
        </>
      )}
      <p className="pequeno apoio">
        <Link to="/status">Ver status do sistema</Link>
      </p>
    </div>
  );
}
