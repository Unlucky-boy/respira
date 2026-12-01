const DATA_HORA = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const HORA = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

export const formatarDataHora = (iso: string): string => DATA_HORA.format(new Date(iso));
export const formatarHora = (iso: string): string => HORA.format(new Date(iso));

const PASSOS: Record<string, string> = {
  CRISE: 'Equipe avisada com prioridade máxima',
  FILA_DE_ATENDIMENTO: 'Na fila da equipe de psicologia',
  AUTOCUIDADO: 'Sem encaminhamento',
};
export const descreverPasso = (tipo: string): string => PASSOS[tipo] ?? tipo;
