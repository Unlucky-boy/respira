-- 001 · Esquema operacional (ADR-001)
-- Derivado das histórias US-01 a US-08 e do diagrama de classes (slide 24).
-- LGPD: guardamos só o necessário para contato e para os indicadores agregados.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE usuario (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  id_institucional varchar(40)  NOT NULL UNIQUE,
  nome             varchar(120) NOT NULL,
  email            varchar(160) NOT NULL UNIQUE,
  papel            varchar(20)  NOT NULL CHECK (papel IN ('ESTUDANTE', 'PSICOLOGIA')),
  curso            varchar(80),
  periodo          smallint CHECK (periodo BETWEEN 1 AND 14),
  registro_crp     varchar(20),
  criado_em        timestamptz  NOT NULL DEFAULT now(),
  -- Estudante precisa de curso (indicadores por curso); profissional precisa de CRP.
  CONSTRAINT usuario_dados_por_papel CHECK (
    (papel = 'ESTUDANTE'  AND curso IS NOT NULL AND registro_crp IS NULL) OR
    (papel = 'PSICOLOGIA' AND registro_crp IS NOT NULL)
  )
);

-- US-02 / US-08: um consentimento por versão do termo; ativo = não revogado.
CREATE TABLE consentimento (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id    uuid        NOT NULL REFERENCES usuario(id),
  versao_termo  varchar(20) NOT NULL,
  aceito_em     timestamptz NOT NULL DEFAULT now(),
  revogado_em   timestamptz,
  CONSTRAINT consentimento_revogacao_posterior CHECK (revogado_em IS NULL OR revogado_em >= aceito_em)
);
-- No máximo um consentimento ativo por estudante.
CREATE UNIQUE INDEX consentimento_um_ativo_por_usuario
  ON consentimento (usuario_id) WHERE revogado_em IS NULL;

-- US-09: regra clínica como dado versionado (itens, opções, faixas e item de risco).
CREATE TABLE escala (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo       varchar(10)  NOT NULL CHECK (codigo IN ('PHQ-9', 'GAD-7')),
  versao       smallint     NOT NULL,
  nome         varchar(120) NOT NULL,
  instrucao    text         NOT NULL,
  itens        jsonb        NOT NULL,
  opcoes       jsonb        NOT NULL,
  faixas       jsonb        NOT NULL,
  item_risco   smallint,
  limiar_risco smallint,
  vigente      boolean      NOT NULL DEFAULT false,
  criada_em    timestamptz  NOT NULL DEFAULT now(),
  UNIQUE (codigo, versao),
  CONSTRAINT escala_risco_completo CHECK ((item_risco IS NULL) = (limiar_risco IS NULL))
);
CREATE UNIQUE INDEX escala_uma_vigente_por_codigo ON escala (codigo) WHERE vigente;

-- US-03: uma sessão agrupa as respostas às escalas enviadas juntas.
CREATE TABLE sessao_triagem (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  uuid        NOT NULL REFERENCES usuario(id),
  enviada_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessao_triagem_por_usuario ON sessao_triagem (usuario_id, enviada_em DESC);

CREATE TABLE resposta (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sessao_id  uuid       NOT NULL REFERENCES sessao_triagem(id),
  escala_id  uuid       NOT NULL REFERENCES escala(id),
  itens      smallint[] NOT NULL,
  UNIQUE (sessao_id, escala_id),
  CONSTRAINT resposta_itens_no_intervalo CHECK (0 <= ALL (itens) AND 3 >= ALL (itens))
);

-- US-04: o resultado guarda a versão da escala que gerou a faixa.
CREATE TABLE resultado (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resposta_id              uuid        NOT NULL UNIQUE REFERENCES resposta(id),
  escore                   smallint    NOT NULL CHECK (escore >= 0),
  faixa                    varchar(30) NOT NULL,
  rotulo                   varchar(40) NOT NULL,
  nivel                    smallint    NOT NULL CHECK (nivel BETWEEN 0 AND 4),
  versao_escala            smallint    NOT NULL,
  mensagem_proximo_passo   text        NOT NULL
);

-- US-05: o alerta tem ciclo de vida e horários próprios — é o que permite medir o SLA.
CREATE TABLE alerta_crise (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sessao_id               uuid        NOT NULL UNIQUE REFERENCES sessao_triagem(id),
  status                  varchar(20) NOT NULL DEFAULT 'ABERTO'
                          CHECK (status IN ('ABERTO', 'NOTIFICADO', 'CONTATO_REGISTRADO')),
  criado_em               timestamptz NOT NULL DEFAULT now(),
  notificado_em           timestamptz,
  contato_registrado_em   timestamptz,
  contato_registrado_por  uuid REFERENCES usuario(id)
);
CREATE INDEX alerta_crise_abertos ON alerta_crise (criado_em) WHERE status <> 'CONTATO_REGISTRADO';

-- US-06: fila por severidade; crise sempre no topo (prioridade 100).
CREATE TABLE encaminhamento (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sessao_id          uuid        NOT NULL UNIQUE REFERENCES sessao_triagem(id),
  prioridade         smallint    NOT NULL CHECK (prioridade BETWEEN 1 AND 100),
  status             varchar(20) NOT NULL DEFAULT 'NA_FILA'
                     CHECK (status IN ('NA_FILA', 'CONTATO_REALIZADO')),
  criado_em          timestamptz NOT NULL DEFAULT now(),
  contato_em         timestamptz,
  profissional_id    uuid REFERENCES usuario(id),
  observacao_contato text,
  CONSTRAINT encaminhamento_contato_completo CHECK (
    (status = 'NA_FILA' AND contato_em IS NULL) OR
    (status = 'CONTATO_REALIZADO' AND contato_em IS NOT NULL AND profissional_id IS NOT NULL)
  )
);
CREATE INDEX encaminhamento_fila ON encaminhamento (prioridade DESC, criado_em) WHERE status = 'NA_FILA';

-- ADR-002: outbox gravada na mesma transação do alerta; o worker envia e reenvia.
CREATE TABLE outbox (
  id                   bigserial PRIMARY KEY,
  tipo                 varchar(40) NOT NULL,
  payload              jsonb       NOT NULL,
  criado_em            timestamptz NOT NULL DEFAULT now(),
  tentativas           integer     NOT NULL DEFAULT 0,
  proxima_tentativa_em timestamptz NOT NULL DEFAULT now(),
  enviado_em           timestamptz,
  ultimo_erro          text
);
CREATE INDEX outbox_pendentes ON outbox (proxima_tentativa_em) WHERE enviado_em IS NULL;
