# ADR-003 · Base analítica anonimizada

**Status:** Aceito, com refinamento na implementação

## Decisão
O BI acessa só o schema `analitico`, somente leitura, sem identificadores. Grupos com menos de 5
respondentes são suprimidos.

## Refinamento (implementação, a validar com a psicologia)
"Grupo" ficou ambíguo. Implementamos duas views:
- `analitico.respondentes_por_curso`: suprime curso × mês com menos de 5 respondentes.
- `analitico.distribuicao_severidade`: suprime **cada célula** (curso × mês × escala × faixa) com
  menos de 5. É mais protetor — uma célula "grave = 1" num curso de 6 pessoas reidentificaria alguém —,
  mas com poucos dados o painel fica vazio.

**Decisão pendente do grupo:** manter a supressão por célula (recomendado) ou aceitar o risco.

## Consequências
Painel seguro por construção; dados periódicos, sem recortes finos. O painel (Metabase) e o papel
somente leitura no banco ficam fora do protótipo.
