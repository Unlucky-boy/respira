# Modelo de dados

![Diagrama entidade-relacionamento](modelo-er.svg)

Fonte editável: [`modelo-er.mmd`](modelo-er.mmd). Esquema real: `backend/migrations/*.sql`.

## Da história à tabela

| História | Lê / grava | Onde fica |
|---|---|---|
| US-01 | identidade e papel | `usuario` |
| US-02, US-08 | aceite, versão do termo, revogação | `consentimento` (índice único parcial: 1 ativo por usuário) |
| US-03 | respostas 0–3 por item | `sessao_triagem`, `resposta` |
| US-04 | escore, faixa, versão da escala, mensagem | `resultado` |
| US-05 | alerta e horários de cada etapa; notificação | `alerta_crise`, `outbox` |
| US-06 | prioridade, status, quem contatou e quando | `encaminhamento` |
| US-07 | agregados sem identificação | views `analitico.*` |
| US-09 | itens, opções, faixas, item/limiar de risco | `escala` (jsonb, versionada) |
| US-10 | quem fez o quê e quando | `audit_log` (append-only) |

## Decisões e justificativas

- **Regra clínica como dado (US-09).** Faixas, opções e item de risco estão em `escala`, não no código.
  Uma nova versão é uma linha nova; `resultado.versao_escala` diz qual versão gerou cada faixa.
- **Integridade no banco, não só na API.** `CHECK` em papel, faixas de valores (`0 <= ALL(itens)`),
  status e coerência de campos (contato exige horário e profissional); índices únicos parciais para
  "um consentimento ativo" e "uma escala vigente por código".
- **Append-only garantido pelo banco.** Gatilhos recusam UPDATE, DELETE e TRUNCATE em `audit_log`.
  O de TRUNCATE foi acrescentado depois que percebemos, na implementação, que os gatilhos por linha
  não o cobriam.
- **Índices para as consultas reais:** fila (`prioridade DESC, criado_em` parcial em `NA_FILA`),
  outbox pendente (parcial em `enviado_em IS NULL`), histórico do estudante, alertas abertos.

## LGPD: o mínimo necessário

- Guardamos nome e e-mail institucional (a psicologia precisa contatar o estudante), curso e período
  (indicadores agregados). Nada de CPF, telefone, endereço, data de nascimento ou gênero.
- A outbox (que sai do sistema) carrega só identificadores do caso.
- O schema `analitico` não tem nome, e-mail nem id.
- Todos os dados de seed são fictícios.

## Riscos conhecidos

| Risco | Situação |
|---|---|
| `audit_log` cresce sem limite | Aceitável no volume de uma universidade; particionar por mês se necessário. |
| Views analíticas calculadas a cada consulta | Trocar por *materialized view* atualizada pelo worker quando houver painel. |
| Revogação não anonimiza dados já coletados | Pendência declarada; depende de política de retenção (encarregado LGPD). |
| Supressão por célula esvazia o painel com poucos dados | Decisão pendente do grupo (ADR-003). |
