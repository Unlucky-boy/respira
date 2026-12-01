/**
 * Respostas fictícias cobrindo todas as faixas e um caso de crise (item 9 >= 1).
 * Os 6 estudantes de Sistemas de Informação garantem um grupo >= 5 no schema analítico;
 * Medicina e Física (2 cada) demonstram a supressão de grupos pequenos (ADR-003).
 * Os estudantes 2026100005 e 2026100010 ficam sem triagem para a demonstração ao vivo.
 */
export const TRIAGENS_FICTICIAS = [
  { idInstitucional: '2026100001', phq9: [1, 1, 1, 1, 0, 1, 0, 0, 0], gad7: [1, 1, 0, 1, 0, 1, 0] },
  { idInstitucional: '2026100002', phq9: [2, 2, 1, 2, 1, 1, 2, 1, 0], gad7: [2, 2, 2, 1, 1, 2, 1] },
  { idInstitucional: '2026100003', phq9: [2, 3, 2, 2, 2, 3, 2, 1, 1], gad7: [2, 2, 2, 2, 1, 2, 2] },
  { idInstitucional: '2026100004', phq9: [0, 0, 1, 1, 0, 0, 0, 0, 0], gad7: [0, 1, 1, 0, 0, 0, 0] },
  { idInstitucional: '2026100006', phq9: [3, 3, 2, 3, 2, 2, 3, 2, 0], gad7: [3, 3, 3, 2, 2, 2, 3] },
  { idInstitucional: '2026100007', phq9: [1, 2, 2, 2, 1, 1, 1, 0, 0], gad7: [2, 2, 2, 2, 1, 1, 1] },
  { idInstitucional: '2026100008', phq9: [1, 1, 1, 1, 1, 1, 1, 0, 0], gad7: [1, 1, 1, 1, 0, 0, 0] },
  { idInstitucional: '2026100009', phq9: [0, 1, 0, 1, 0, 0, 0, 0, 0], gad7: [0, 0, 1, 0, 0, 0, 0] },
];
