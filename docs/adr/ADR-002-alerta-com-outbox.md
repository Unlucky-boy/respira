# ADR-002 · Alerta de crise com outbox transacional

**Status:** Aceito

## Contexto
"Se o item 9 indicar risco, o alerta não pode se perder." Notificar a equipe direto na requisição
(sugestão inicial da IA no projeto arquitetural) faria uma falha de e-mail/SMS apagar o alerta.

## Decisão
Resposta, resultado, alerta e mensagem da outbox são gravados na **mesma transação**. Um worker lê a
outbox (`FOR UPDATE SKIP LOCKED`), envia e reenvia com backoff exponencial (5 s, 10 s, 20 s… até
10 min) até confirmar. Nunca desiste. A outbox é uma tabela do PostgreSQL (sem Redis/RabbitMQ).

## Consequências
- Nenhum alerta se perde: se a transação confirma, o alerta existe.
- A equipe pode receber duplicata (envio confirmado mas commit falho); a mensagem traz o ID do caso.
- A notificação só carrega `alertaId` e `sessaoId`; os detalhes ficam no Respira.
- O 1º envio confirmado grava `notificado_em` mesmo se o contato já tiver sido registrado antes
  (correção feita na implementação: sem isso o horário se perdia e o SLA ficava sem dado).

## Verificação
`backend/test/integracao/crise.spec.ts`: provedor fora do ar → alerta permanece → provedor volta →
reenvio → `NOTIFICADO`; falha no meio da transação → nada gravado.
