-- 002 · Versão 1 das escalas PHQ-9 e GAD-7 (US-09: regra clínica como dado).
-- Faixas padronizadas (Kroenke et al., 2001; Spitzer et al., 2006). Encaminhamento a partir
-- de "moderado" (escore >= 10), coerente com Santos et al. (2013), corte > 9 no PHQ-9.
-- Textos dos itens: conferir contra a tradução oficial em português (PHQ Screeners/Pfizer).

INSERT INTO escala (codigo, versao, nome, instrucao, itens, opcoes, faixas, item_risco, limiar_risco, vigente)
VALUES (
  'PHQ-9', 1, 'Questionário sobre a saúde do paciente (PHQ-9)',
  'Durante as últimas 2 semanas, com que frequência você foi incomodado(a) por qualquer um dos problemas abaixo?',
  '["Pouco interesse ou pouco prazer em fazer as coisas",
    "Se sentir para baixo, deprimido(a) ou sem perspectiva",
    "Dificuldade para pegar no sono ou permanecer dormindo, ou dormir mais do que de costume",
    "Se sentir cansado(a) ou com pouca energia",
    "Falta de apetite ou comendo demais",
    "Se sentir mal consigo mesmo(a), ou achar que é um fracasso ou que decepcionou sua família ou você mesmo(a)",
    "Dificuldade para se concentrar nas coisas, como ler ou assistir a um vídeo",
    "Lentidão para se movimentar ou falar, a ponto de outras pessoas perceberem; ou o oposto: estar tão agitado(a) ou inquieto(a) que fica andando de um lado para o outro muito mais do que de costume",
    "Pensar em se ferir de alguma maneira ou que seria melhor estar morto(a)"]',
  '[{"valor":0,"rotulo":"Nenhuma vez"},{"valor":1,"rotulo":"Vários dias"},
    {"valor":2,"rotulo":"Mais da metade dos dias"},{"valor":3,"rotulo":"Quase todos os dias"}]',
  '[{"min":0,"max":4,"faixa":"MINIMO","rotulo":"Mínimo","nivel":0,"encaminhar":false,
     "mensagem":"Suas respostas indicam poucos sintomas depressivos neste momento. Continue cuidando do sono, da alimentação e dos vínculos, e refaça a triagem quando sentir necessidade."},
    {"min":5,"max":9,"faixa":"LEVE","rotulo":"Leve","nivel":1,"encaminhar":false,
     "mensagem":"Suas respostas indicam sintomas depressivos em nível leve. Vale observar como você se sente nas próximas semanas; os conteúdos de autocuidado e os grupos de acolhimento da universidade podem ajudar."},
    {"min":10,"max":14,"faixa":"MODERADO","rotulo":"Moderado","nivel":2,"encaminhar":true,
     "mensagem":"Suas respostas indicam sintomas depressivos em nível moderado. Recomendamos conversar com a equipe de psicologia: você foi incluído(a) na fila de atendimento."},
    {"min":15,"max":19,"faixa":"MODERADAMENTE_GRAVE","rotulo":"Moderadamente grave","nivel":3,"encaminhar":true,
     "mensagem":"Suas respostas indicam sintomas depressivos em nível moderadamente grave. Você foi incluído(a) com prioridade na fila da equipe de psicologia."},
    {"min":20,"max":27,"faixa":"GRAVE","rotulo":"Grave","nivel":4,"encaminhar":true,
     "mensagem":"Suas respostas indicam sintomas depressivos em nível grave. Você foi incluído(a) com alta prioridade na fila da equipe de psicologia."}]',
  9, 1, true
), (
  'GAD-7', 1, 'Escala de transtorno de ansiedade generalizada (GAD-7)',
  'Nas últimas 2 semanas, com que frequência você foi incomodado(a) pelos problemas abaixo?',
  '["Sentir-se nervoso(a), ansioso(a) ou muito tenso(a)",
    "Não ser capaz de impedir ou de controlar as preocupações",
    "Preocupar-se muito com diversas coisas",
    "Dificuldade para relaxar",
    "Ficar tão agitado(a) que se torna difícil permanecer sentado(a)",
    "Ficar facilmente aborrecido(a) ou irritado(a)",
    "Sentir medo como se algo horrível fosse acontecer"]',
  '[{"valor":0,"rotulo":"Nenhuma vez"},{"valor":1,"rotulo":"Vários dias"},
    {"valor":2,"rotulo":"Mais da metade dos dias"},{"valor":3,"rotulo":"Quase todos os dias"}]',
  '[{"min":0,"max":4,"faixa":"MINIMO","rotulo":"Mínimo","nivel":0,"encaminhar":false,
     "mensagem":"Suas respostas indicam poucos sintomas de ansiedade neste momento."},
    {"min":5,"max":9,"faixa":"LEVE","rotulo":"Leve","nivel":1,"encaminhar":false,
     "mensagem":"Suas respostas indicam sintomas de ansiedade em nível leve. Técnicas de respiração e organização da rotina de estudos podem ajudar."},
    {"min":10,"max":14,"faixa":"MODERADO","rotulo":"Moderado","nivel":2,"encaminhar":true,
     "mensagem":"Suas respostas indicam sintomas de ansiedade em nível moderado. Recomendamos conversar com a equipe de psicologia: você foi incluído(a) na fila de atendimento."},
    {"min":15,"max":21,"faixa":"GRAVE","rotulo":"Grave","nivel":4,"encaminhar":true,
     "mensagem":"Suas respostas indicam sintomas de ansiedade em nível grave. Você foi incluído(a) com alta prioridade na fila da equipe de psicologia."}]',
  NULL, NULL, true
);
