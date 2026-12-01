import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Enso } from '../componentes/Enso';
import { AvisoNaoDiagnostico, Carregando, MensagemDeErro } from '../componentes/Estados';
import { useFormularioGuiado } from '../hooks/useFormularioGuiado';
import { useRequisicao } from '../hooks/useRequisicao';
import { ErroDaApi } from '../servicos/cliente-http';
import { respira } from '../servicos/respira';
import type { Escala } from '../servicos/tipos';

function useEnvio() {
  const navegar = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<ErroDaApi | null>(null);
  async function enviar(respostas: Parameters<typeof respira.enviarTriagem>[0]) {
    setEnviando(true);
    setErro(null);
    try {
      const resultado = await respira.enviarTriagem(respostas);
      navegar('/resultado', { state: resultado });
    } catch (falha) {
      const erroDaApi = falha as ErroDaApi;
      if (erroDaApi.codigo === 'CONSENTIMENTO_AUSENTE') return navegar('/consentimento');
      setErro(erroDaApi);
      setEnviando(false);
    }
  }
  return { enviar, enviando, erro };
}

function FormularioGuiado({ escalas }: { escalas: Escala[] }) {
  const formulario = useFormularioGuiado(escalas);
  const { enviar, enviando, erro } = useEnvio();
  const legenda = useRef<HTMLLegendElement>(null);
  const { atual, posicao } = formulario;

  // Leva o foco à nova pergunta: quem usa teclado ou leitor de tela acompanha a troca.
  useEffect(() => legenda.current?.focus(), [posicao]);

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (!formulario.ultima) return formulario.avancar();
    if (formulario.completo) void enviar(formulario.envio());
  }

  return (
    <form className="triagem" onSubmit={aoEnviar}>
      <div className="triagem-progresso">
        <Enso progresso={formulario.progresso} rotulo="Progresso da triagem" />
        <p className="triagem-contador">
          {posicao + 1} de {formulario.total}
        </p>
      </div>
      <div>
        <p className="instrucao">
          {atual.escala.codigo}. {atual.escala.instrucao}
        </p>
        <fieldset className="pergunta" key={`${atual.escala.codigo}-${atual.indice}`}>
          <legend ref={legenda} tabIndex={-1}>
            {atual.texto}
          </legend>
          {atual.escala.opcoes.map((opcao) => (
            <label className="opcao" key={opcao.valor}>
              <input
                type="radio"
                name="resposta"
                value={opcao.valor}
                checked={formulario.valorAtual === opcao.valor}
                onChange={() => formulario.responder(opcao.valor)}
              />
              {opcao.rotulo}
            </label>
          ))}
        </fieldset>
        {erro && <MensagemDeErro erro={erro} />}
        <div className="acoes">
          <button
            type="submit"
            className="botao"
            disabled={formulario.valorAtual === undefined || enviando}
          >
            {formulario.ultima ? (enviando ? 'Enviando…' : 'Ver meu resultado') : 'Próxima'}
          </button>
          {posicao > 0 && (
            <button type="button" className="botao botao-secundario" onClick={formulario.voltar}>
              Voltar
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

/** US-03: PHQ-9 e GAD-7, uma pergunta por vez, com o ensō marcando o progresso. */
export function Triagem() {
  const { estado, recarregar } = useRequisicao(useCallback(() => respira.buscarEscalas(), []));
  return (
    <div className="pagina pagina-larga">
      <h1 className="sr-only">Triagem</h1>
      {estado.fase === 'carregando' && (
        <Carregando lento={estado.lento} texto="Preparando as perguntas…" />
      )}
      {estado.fase === 'erro' && <MensagemDeErro erro={estado.erro} aoTentarDeNovo={recarregar} />}
      {estado.fase === 'pronto' && <FormularioGuiado escalas={estado.dados} />}
      <AvisoNaoDiagnostico />
    </div>
  );
}
