-- 004 · Base analítica anonimizada (ADR-003), preparada para o painel da gestão (US-07).
-- O painel (fora do escopo do protótipo) lerá SOMENTE este schema. Sem ids, nomes ou e-mails;
-- grupos com menos de 5 respondentes distintos são suprimidos.

CREATE SCHEMA analitico;

CREATE VIEW analitico.distribuicao_severidade AS
SELECT
  u.curso,
  date_trunc('month', s.enviada_em)::date AS mes,
  e.codigo                               AS escala,
  r.faixa,
  count(DISTINCT u.id)                   AS respondentes
FROM sessao_triagem s
JOIN usuario   u ON u.id = s.usuario_id
JOIN resposta  rp ON rp.sessao_id = s.id
JOIN escala    e ON e.id = rp.escala_id
JOIN resultado r ON r.resposta_id = rp.id
GROUP BY u.curso, date_trunc('month', s.enviada_em), e.codigo, r.faixa
HAVING count(DISTINCT u.id) >= 5;

-- Total de respondentes por curso e mês, também com supressão de grupos < 5.
-- Observação de projeto: na view acima a supressão vale por CÉLULA (curso × mês × escala × faixa),
-- o que é mais protetor que suprimir só o curso: uma célula com 1 pessoa reidentificaria alguém.
CREATE VIEW analitico.respondentes_por_curso AS
SELECT
  u.curso,
  date_trunc('month', s.enviada_em)::date AS mes,
  count(DISTINCT u.id)                    AS respondentes
FROM sessao_triagem s
JOIN usuario u ON u.id = s.usuario_id
GROUP BY u.curso, date_trunc('month', s.enviada_em)
HAVING count(DISTINCT u.id) >= 5;
