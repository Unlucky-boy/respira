import { requisitar } from './cliente-http';
import type {
  CasoNaFila,
  Consentimento,
  Escala,
  RespostaDeEscala,
  ResultadoDaTriagem,
  SituacaoDoConsentimento,
  StatusDeSaude,
  Termo,
  TriagemAnterior,
  Usuario,
} from './tipos';

/** Uma função por endpoint do contrato (docs/openapi.yaml). Componentes só usam estas. */
export const respira = {
  verificarSaude: () => requisitar<StatusDeSaude>('/health', { aceitarStatus: [503] }),

  listarUsuariosDemo: () => requisitar<Usuario[]>('/auth/usuarios-demo'),
  entrarComoDemo: (idInstitucional: string) =>
    requisitar<{ token: string; usuario: Usuario }>('/auth/login-demo', {
      metodo: 'POST',
      corpo: { idInstitucional },
    }),

  consultarTermo: () => requisitar<Termo>('/consentimentos/termo'),
  consultarConsentimento: () => requisitar<SituacaoDoConsentimento>('/consentimentos/meu'),
  aceitarTermo: (versaoTermo: string) =>
    requisitar<Consentimento>('/consentimentos', { metodo: 'POST', corpo: { versaoTermo } }),
  revogarConsentimento: () =>
    requisitar<Consentimento>('/consentimentos/revogacao', { metodo: 'POST' }),

  buscarEscalas: () => requisitar<Escala[]>('/triagens/escalas'),
  enviarTriagem: (respostas: RespostaDeEscala[]) =>
    requisitar<ResultadoDaTriagem>('/triagens', { metodo: 'POST', corpo: { respostas } }),
  listarHistorico: () => requisitar<TriagemAnterior[]>('/triagens/minhas'),

  listarFila: () => requisitar<CasoNaFila[]>('/encaminhamentos/fila'),
  registrarContato: (encaminhamentoId: string, observacao: string) =>
    requisitar<{ status: string }>(`/encaminhamentos/${encaminhamentoId}/contato`, {
      metodo: 'POST',
      corpo: { observacao },
    }),
};
