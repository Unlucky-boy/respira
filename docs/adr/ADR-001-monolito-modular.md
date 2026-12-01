# ADR-001 · Monólito modular com PostgreSQL

**Status:** Aceito · **Data:** [dd/mm/2026] · **Decisores:** João Gabriel Freitas, Guilherme dos Santos Farias, Kacio Gabriel Tenorio, João Felipe Rufino

## Contexto
Prazo de 2 sprints, equipe pequena sem experiência em DevOps e dados de saúde mental, sensíveis pela
LGPD (art. 11). O SLA de resposta à crise não foi definido pela instituição: a arquitetura registra
cada etapa do alerta com horário, para que o SLA possa ser medido depois.

## Decisão
Monólito modular (Node.js + NestJS) com um único PostgreSQL, worker em segundo plano lendo uma
outbox, SPA React e BI sobre schema anonimizado. Módulos com fronteiras explícitas: Consentimento,
Triagem, Crise, Encaminhamento, Gestão e Auditoria.

Escolhido na matriz ponderada (slide 16): **A = 74 × B (BaaS/serverless) = 67**. A ganha onde o risco
é do estudante (crise, privacidade, auditoria: peso 8 de 18).

## Alternativas
- **BaaS/serverless (Supabase/Firebase):** mais rápida, mas põe dado sensível em provedor sem contrato
  institucional e espalha regras clínicas entre RLS, funções e frontend.
- **Microsserviços:** custo de DevOps e consistência eventual no fluxo de crise.

## Consequências
- Ganhos: transação única resposta → alerta → fila; auditoria centralizada; testes simples.
- Custos aceitos: mais infraestrutura própria; escala vertical; um único deploy.

## Como aparece no código
`backend/src/<modulo>/` = um módulo Nest por fronteira. Camadas: controller → service → domínio
(classes puras) / repositório (único lugar com SQL). Ver `AGENTS.md`.

## Gatilhos de revisão
1. Vários campi com picos acima de [N] triagens/min. 2. Crise precisa de mais disponibilidade que o
resto. 3. A instituição oferece provedor gerenciado com contrato LGPD.
