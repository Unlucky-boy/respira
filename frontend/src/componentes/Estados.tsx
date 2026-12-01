import { ErroDaApi } from '../servicos/cliente-http';
import { Enso } from './Enso';

export function Carregando({ lento, texto = 'Carregando…' }: { lento: boolean; texto?: string }) {
  return (
    <div className="estado" role="status" aria-live="polite">
      <Enso tamanho={44} rotulo="Carregando" />
      <div>
        <p style={{ margin: 0 }}>{texto}</p>
        {lento && (
          <p className="apoio pequeno" style={{ margin: 0 }}>
            O servidor gratuito dorme quando ninguém usa e pode levar até um minuto para acordar.
            Seguimos tentando.
          </p>
        )}
      </div>
    </div>
  );
}

export function MensagemDeErro({
  erro,
  aoTentarDeNovo,
}: {
  erro: ErroDaApi;
  aoTentarDeNovo?: () => void;
}) {
  return (
    <div className="estado erro" role="alert">
      <div>
        <p style={{ margin: 0 }}>{erro.message}</p>
        {aoTentarDeNovo && (
          <button type="button" className="botao-texto" onClick={aoTentarDeNovo}>
            Tentar de novo
          </button>
        )}
      </div>
    </div>
  );
}

export function AvisoNaoDiagnostico({ texto }: { texto?: string }) {
  return (
    <p className="aviso">
      {texto ??
        'O Respira faz triagem e encaminhamento. Ele não faz diagnóstico: só um profissional de saúde pode fazer uma avaliação clínica.'}
    </p>
  );
}

export function AjudaImediata({ titulo = 'Se precisar conversar agora' }: { titulo?: string }) {
  return (
    <div className="telefones" aria-label={titulo}>
      <a className="telefone" href="tel:188">
        CVV 188
      </a>
      <a className="telefone" href="tel:192">
        SAMU 192
      </a>
    </div>
  );
}
