-- 003 · Trilha de auditoria append-only (US-10, ADR-001).
-- O próprio banco recusa UPDATE e DELETE: nem um bug na API consegue apagar a trilha.

CREATE TABLE audit_log (
  id           bigserial PRIMARY KEY,
  ocorrido_em  timestamptz NOT NULL DEFAULT now(),
  ator_id      uuid REFERENCES usuario(id),
  acao         varchar(60) NOT NULL,
  entidade     varchar(40) NOT NULL,
  entidade_id  varchar(60),
  detalhes     jsonb       NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX audit_log_por_entidade ON audit_log (entidade, entidade_id);

CREATE FUNCTION audit_log_impedir_alteracao() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_log é append-only: % não é permitido', TG_OP;
END;
$$;

CREATE TRIGGER audit_log_somente_insercao
  BEFORE UPDATE OR DELETE ON audit_log
  FOR EACH ROW EXECUTE FUNCTION audit_log_impedir_alteracao();

-- TRUNCATE não dispara gatilhos por linha: sem este, a trilha poderia ser esvaziada de uma vez.
CREATE TRIGGER audit_log_sem_truncate
  BEFORE TRUNCATE ON audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION audit_log_impedir_alteracao();
