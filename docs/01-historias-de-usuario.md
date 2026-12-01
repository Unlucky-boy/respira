# Histórias de usuário e critérios de aceite

As 10 histórias abaixo são as do projeto arquitetural (slides 5 e 6), derivadas do backlog de 22 HUs
do [board](https://github.com/users/Unlucky-boy/projects/2). **Escopo do protótipo:** US-01 a US-06 e
US-08 (todas *Must Have*). As demais ficam preparadas na arquitetura, mas fora desta entrega.

Cada critério aponta o teste que o verifica. `I:` = teste de integração em `backend/test/integracao`,
`U:` = unitário em `backend/test/unit`, `F:` = frontend em `frontend/test`, `E2E:` = `e2e/teste_aceite.py`.

| HU | No protótipo? | Atributo que pressiona |
|---|---|---|
| US-01 Login institucional | Sim, simplificada (ADR-004) | Segurança |
| US-02 Consentimento | Sim | Privacidade |
| US-03 Formulário guiado | Sim | Usabilidade |
| US-04 Resultado com próximo passo | Sim | Clareza ética |
| US-05 Alerta de crise rastreável | Sim | Confiabilidade |
| US-06 Fila por severidade e registro de contato | Sim | Confiabilidade |
| US-07 Indicadores agregados anônimos | Só a base analítica (migration 004) | Privacidade |
| US-08 Revogar consentimento | Sim | Privacidade |
| US-09 Escalas versionadas | Só o modelo de dados (escala como dado) | Manutenibilidade |
| US-10 Trilha de auditoria | Gravação sim; tela de consulta não | Auditabilidade |

---

## US-01 · Entrar com o login institucional
**Como** estudante ou profissional, **quero** entrar com o login da universidade, **para** não criar outra senha.

- [x] Toda rota que expõe dado pessoal exige token válido; sem token → 401. (I: triagem, "exige autenticação")
- [x] O token carrega só `id` e `papel`, nenhum dado sensível. (I: plataforma)
- [x] Cada papel só acessa as próprias rotas (estudante não vê a fila; psicologia não envia triagem). (I: triagem, fila)
- [ ] **Divergência declarada:** o SSO institucional (OIDC) foi substituído por login de demonstração com pessoas fictícias — ver [ADR-004](adr/ADR-004-login-de-demonstracao.md).

## US-02 · Consentimento antes de qualquer coleta
**Como** estudante, **quero** aceitar ou recusar o termo antes de responder, **para** decidir sobre meus dados.

- [x] Sem consentimento ativo, a triagem é recusada (403 `CONSENTIMENTO_AUSENTE`) e **nada** é gravado. (I: consentimento)
- [x] O aceite registra versão do termo e horário, e entra na trilha de auditoria. (I: consentimento)
- [x] Aceitar uma versão diferente da vigente é recusado (409). (I: consentimento)
- [x] Recusar não chama a API e oferece contato de ajuda (CVV 188). (E2E)
- [x] O termo diz explicitamente que o Respira não faz diagnóstico. (I: consentimento)

## US-03 · Responder PHQ-9 e GAD-7 em formulário guiado
**Como** estudante, **quero** responder uma pergunta por vez, **para** não me sentir diante de um formulário clínico.

- [x] As 16 perguntas aparecem uma por vez, com progresso visível (ensō + "n de 16"). (F, E2E)
- [x] Não é possível avançar sem responder. (F)
- [x] O formulário inteiro pode ser respondido só com o teclado. (F, E2E)
- [x] Respostas fora do formato são recusadas com mensagem clara: 400 (formato) e 422 (itens não batem com a escala). (I: triagem)

## US-04 · Ver o resultado em faixas, com aviso e próximo passo
**Como** estudante, **quero** ver meu resultado em linguagem simples, **para** saber o que fazer a seguir.

- [x] O resultado mostra escore e faixa padronizada de cada escala e a versão da escala usada. (I: triagem; U: classificador)
- [x] Todo resultado traz o aviso de não diagnóstico. (I: triagem, E2E)
- [x] Nenhum texto usa linguagem de diagnóstico ("você tem depressão"). (I: triagem)
- [x] Próximo passo: autocuidado (mínimo/leve), fila de atendimento (moderado ou mais) ou crise. (U: próximo passo)
- [x] Em crise, a mensagem da faixa não tranquiliza o estudante ("poucos sintomas"). (U, I: crise)
- [x] Resultado exibido em ≤ 2 s: o cálculo é síncrono; e-mail fica para o worker. (cenário de desempenho, slide 10)

## US-05 · Alerta de crise rastreável
**Como** equipe de psicologia, **quero** receber um alerta quando o item 9 do PHQ-9 indicar risco, **para** agir a tempo.

- [x] Item 9 ≥ 1 cria alerta com prioridade máxima (100), mesmo com escore baixo. (U: crise policy; I: crise)
- [x] Resposta, alerta e mensagem da outbox são gravados na mesma transação; se algo falha, nada fica. (I: crise)
- [x] Com o provedor de notificação fora do ar, o alerta permanece e o worker reenvia com backoff. (I: crise — cenário 1)
- [x] Cada etapa do alerta tem horário (`criado_em`, `notificado_em`, `contato_registrado_em`) para medir o SLA. (I: crise)
- [x] A mensagem de notificação não carrega dado sensível, só o ID do caso. (I: crise)
- [ ] **Pendência declarada (`risco-declarado`):** o SLA de primeiro contato humano depende da coordenação de psicologia.

## US-06 · Ver a fila por severidade e registrar o contato
**Como** equipe de psicologia, **quero** ver os casos por gravidade, **para** atender primeiro quem mais precisa.

- [x] Crise sempre no topo; abaixo, maior nível entre as escalas; empate por ordem de chegada. (I: fila; E2E)
- [x] Registrar o contato tira o caso da fila e fecha o alerta com horário e responsável. (I: fila; F; E2E)
- [x] Não é possível registrar contato duas vezes (409), em caso inexistente (404) ou com id malformado (400). (I: fila)
- [x] Toda consulta à fila (acesso a dado identificável) fica na trilha de auditoria. (I: fila)

## US-07 · Indicadores agregados e anônimos (fora do escopo do protótipo)
- [x] Base preparada: schema `analitico` sem nomes nem e-mails, grupos com menos de 5 respondentes suprimidos. (I: plataforma)
- [ ] Painel (Metabase) não implementado.

## US-08 · Revogar o consentimento a qualquer momento
**Como** estudante, **quero** revogar meu consentimento, **para** parar a coleta quando quiser.

- [x] Revogar bloqueia imediatamente novas triagens. (I: consentimento; E2E)
- [x] Revogação fica na trilha de auditoria; é possível consentir de novo depois. (I: consentimento)
- [ ] **Pendência declarada:** a anonimização dos dados já coletados depende de política de retenção a definir com o encarregado de dados (LGPD). O protótipo só bloqueia novas coletas.

## US-09 e US-10 (fora do escopo)
- US-09: faixas, opções, item e limiar de risco já são **dados** da tabela `escala` (versionada, uma vigente por código); o resultado guarda a versão. Falta a tela de administração.
- US-10: a trilha `audit_log` é gravada e o banco recusa UPDATE, DELETE e TRUNCATE. Falta a tela de consulta.
