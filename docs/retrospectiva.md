# Retrospectiva: o uso de IA no Respira

*Rascunho baseado no registro de uso de IA. O grupo revisa, completa os colchetes e reescreve no próprio tom antes de entregar.*

## 1. Ferramentas, planos e limites

Usamos o Claude Opus 5.5 em claude.ai ([plano]) com ambiente de execução de código, o que permitiu
que a IA rodasse migrations, testes contra PostgreSQL real e o navegador. [Outras ferramentas dos
integrantes, se houver.] Três limites atrapalharam: o tamanho máximo de cada resposta, que obrigou a
dividir o trabalho em duas mensagens; o ambiente reiniciou entre elas e o banco local parou; e a IA
não tem acesso às nossas contas, então o deploy no Neon, Render e Vercel foi feito por nós. O Render
gratuito impôs uma decisão de arquitetura: sem worker gratuito, o worker roda dentro da API (ADR-005).

## 2. Critérios que a IA seguiu sozinha e os que precisaram ser exigidos

Como pedimos que o guia de código (AGENTS.md) fosse escrito antes do código, a IA seguiu desde o
início as camadas do ADR-001 (SQL só nos repositórios, regras clínicas em classes puras), os nomes do
domínio em português, a transação única do ADR-002 e os testes junto com cada módulo. O que escapou
só foi pego por verificação automática: o linter barrou uma função com complexidade 11 e construtores
de injeção de dependência acima do limite de parâmetros; o jsx-a11y conferiu rótulos e teclado. A
lição é que a IA segue regras **verificáveis** muito melhor do que regras só escritas.

## 3. Três erros da IA e como foram percebidos

1. **Mensagem contraditória em crise.** Um estudante que marcou o item 9 via o bloco de crise e,
   logo abaixo, "suas respostas indicam poucos sintomas… continue cuidando do sono". Todos os testes
   passavam. Foi percebido **olhando o screenshot** da tela de resultado. É o erro mais grave: técnico
   correto, eticamente errado. Virou regra de domínio com teste.
2. **Horário do alerta perdido.** Se a psicóloga registrava o contato antes de o worker enviar a
   notificação, `notificado_em` ficava nulo para sempre, justamente o dado do SLA de crise. Percebido
   consultando o banco depois do teste de aceite.
3. **"Append-only" incompleto.** O gatilho recusava UPDATE e DELETE, mas um TRUNCATE apagava a trilha
   inteira. Percebido ao pensar em como zerar o banco para os testes.

Também houve erros nos próprios testes da IA: o teste de aceite supôs que a crise mais recente vinha
primeiro, quando a regra é ordem de chegada entre crises. O código estava certo e o teste, errado.

## 4. Divergências da arquitetura projetada e como corrigimos

Não houve divergência de camadas: a regra "nenhum `fetch` fora da camada de serviço" foi colocada no
linter. As divergências foram de infraestrutura e de escopo, todas registradas como ADR: login de
demonstração no lugar do SSO (ADR-004), worker embutido na API e notificação por log (ADR-005), BI
fora do protótipo. A implementação também revelou que o ADR-003 era ambíguo ("grupos com menos de
5"): suprimir por célula protege mais, mas esvazia o painel. Isso ficou como decisão pendente.
[O que o grupo decidiu.]

## 5. Proporção aceito, ajustado e reescrito

Todo o código inicial foi gerado pela IA, que corrigiu sozinha os defeitos que encontrou ao
verificar. Depois da revisão do grupo: aproximadamente [x]% aceito como veio, [y]% ajustado e [z]%
reescrito à mão (medido com `git diff` entre o commit da IA e o final). [Comentar onde se concentraram
os ajustes.]

## 6. O que faríamos diferente

- **Pedidos pequenos de verdade.** Um prompt "finalize tudo" produziu código bom, mas tirou de nós a
  revisão a cada incremento e o histórico de commits por integrante. Faríamos um prompt por história,
  com a estrutura fixa do AGENTS.md, e um integrante revisando cada entrega antes da próxima.
- **Pedir à IA que leia a tela como o usuário.** O erro mais grave só apareceu na revisão visual.
  Incluiríamos no prompt: "releia cada mensagem como um estudante em crise a leria".
- **Resolver ambiguidades antes de gerar código.** O limiar de supressão e o SLA de crise deveriam
  ter sido validados com a psicologia antes da etapa 4.
- **Transformar regras em verificações** desde o início (linter, testes de contrato), porque são elas
  que a IA não consegue ignorar.
