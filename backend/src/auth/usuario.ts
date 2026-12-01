export type Papel = 'ESTUDANTE' | 'PSICOLOGIA';

export interface Usuario {
  id: string;
  idInstitucional: string;
  nome: string;
  email: string;
  papel: Papel;
  curso: string | null;
  periodo: number | null;
}

/** O que o token carrega: o mínimo para autorizar, sem dado sensível. */
export interface UsuarioAutenticado {
  id: string;
  papel: Papel;
}
