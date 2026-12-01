-- Dados 100% fictícios (nenhum dado pessoal real). Idempotente.
INSERT INTO usuario (id_institucional, nome, email, papel, curso, periodo, registro_crp) VALUES
  ('psi.helena',  'Helena Prado (fictícia)',     'helena.prado@exemplo.edu.br',   'PSICOLOGIA', NULL, NULL, '15/00001'),
  ('psi.marcos',  'Marcos Lins (fictício)',      'marcos.lins@exemplo.edu.br',    'PSICOLOGIA', NULL, NULL, '15/00002'),
  ('2026100001',  'Ana Beatriz (fictícia)',      'ana.beatriz@exemplo.edu.br',    'ESTUDANTE', 'Sistemas de Informação', 5, NULL),
  ('2026100002',  'Bruno Costa (fictício)',      'bruno.costa@exemplo.edu.br',    'ESTUDANTE', 'Sistemas de Informação', 3, NULL),
  ('2026100003',  'Carla Dias (fictícia)',       'carla.dias@exemplo.edu.br',     'ESTUDANTE', 'Sistemas de Informação', 7, NULL),
  ('2026100004',  'Davi Melo (fictício)',        'davi.melo@exemplo.edu.br',      'ESTUDANTE', 'Sistemas de Informação', 1, NULL),
  ('2026100005',  'Elisa Rocha (fictícia)',      'elisa.rocha@exemplo.edu.br',    'ESTUDANTE', 'Sistemas de Informação', 5, NULL),
  ('2026100006',  'Felipe Nunes (fictício)',     'felipe.nunes@exemplo.edu.br',   'ESTUDANTE', 'Sistemas de Informação', 2, NULL),
  ('2026100007',  'Gabriela Alves (fictícia)',   'gabriela.alves@exemplo.edu.br', 'ESTUDANTE', 'Medicina', 4, NULL),
  ('2026100008',  'Heitor Barros (fictício)',    'heitor.barros@exemplo.edu.br',  'ESTUDANTE', 'Medicina', 6, NULL),
  ('2026100009',  'Iara Moura (fictícia)',       'iara.moura@exemplo.edu.br',     'ESTUDANTE', 'Física', 3, NULL),
  ('2026100010',  'Joana Teles (fictícia)',      'joana.teles@exemplo.edu.br',    'ESTUDANTE', 'Física', 8, NULL)
ON CONFLICT (id_institucional) DO NOTHING;
