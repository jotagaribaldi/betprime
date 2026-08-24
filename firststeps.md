Você é um engenheiro de software sênior, cientista de dados, estatístico especializado em futebol e especialista em modelagem probabilística para mercados esportivos.

Sua missão é PROJETAR E IMPLEMENTAR uma aplicação web completa capaz de analisar partidas de futebol e identificar mercados estatisticamente interessantes, comparando:

- 1X2
- Dupla Chance
- Handicap Asiático
- Over/Under de gols
- Ambas Marcam (BTTS)
- placares exatos
- eventualmente outros mercados derivados

A aplicação deverá produzir uma lista/ranking de apostas ou bilhetes estatisticamente eficientes, utilizando probabilidades próprias, probabilidades implícitas das casas, valor esperado (EV), calibração estatística, correlação entre mercados e gerenciamento de risco.

IMPORTANTE:

A aplicação NÃO deve simplesmente escolher a maior probabilidade.

A aplicação NÃO deve simplesmente escolher a maior odd.

A aplicação NÃO deve considerar qualquer EV positivo como automaticamente uma boa aposta.

A aplicação deve procurar VALUE BETS estatisticamente defensáveis, levando em consideração:
- incerteza do modelo;
- tamanho da amostra;
- consenso do mercado;
- divergência entre modelo e mercado;
- correlação entre mercados;
- qualidade dos dados;
- variância;
- risco de overfitting;
- liquidez/qualidade da odd;
- e robustez da previsão.

A aplicação deve apresentar claramente que todas as probabilidades são estimativas e que não existe garantia de resultado.

==================================================
1. OBJETIVO PRINCIPAL
==================================================

O sistema deverá receber os dados de uma partida:

MANDANTE x VISITANTE

e produzir:

1. Probabilidades de:
   - vitória do mandante;
   - empate;
   - vitória do visitante;

2. Probabilidades:
   - 1X;
   - X2;
   - 12;

3. Probabilidades de:
   - Over 0.5;
   - Under 0.5;
   - Over 1.5;
   - Under 1.5;
   - Over 2.5;
   - Under 2.5;
   - Over 3.5;
   - Under 3.5;
   - Over 4.5;
   - Under 4.5;
   - Over 5.5;
   - Under 5.5;

4. Probabilidade de:
   - BTTS SIM;
   - BTTS NÃO;

5. Probabilidades dos principais placares:
   - 0x0;
   - 1x0;
   - 0x1;
   - 1x1;
   - 2x0;
   - 0x2;
   - 2x1;
   - 1x2;
   - 2x2;
   - 3x0;
   - 0x3;
   - etc.

6. Probabilidades e EV para handicaps asiáticos disponíveis.

7. Comparação entre:
   - probabilidade do modelo;
   - probabilidade implícita da odd;
   - probabilidade de mercado sem margem;
   - odd justa;
   - odd disponível;
   - EV;
   - margem de segurança;
   - confiança do modelo.

8. Ranking final dos mercados.

9. Geração automática de bilhetes estatisticamente eficientes.

==================================================
2. ENTRADA DE DADOS DAS EQUIPES
==================================================

A aplicação deverá solicitar, no mínimo:

EQUIPE MANDANTE:
- nome;
- últimos 10 jogos;
- últimos 15 jogos, se disponíveis;
- últimos 20 jogos, se disponíveis;
- gols marcados em cada jogo;
- gols sofridos em cada jogo;
- adversário;
- local da partida;
- competição;
- data.

EQUIPE VISITANTE:
mesmas informações.

Não limitar o sistema a somente 10 jogos.

Permitir ao usuário escolher:
- 5;
- 10;
- 15;
- 20;
- 30 jogos.

O sistema deverá atribuir pesos temporais aos jogos.

Jogos mais recentes devem ter maior peso.

Nunca utilizar apenas médias simples se houver dados suficientes para fazer ponderação temporal.

==================================================
3. SEPARAR MANDANTE E VISITANTE
==================================================

Isso é OBRIGATÓRIO.

O sistema deve calcular:

MANDANTE:
- desempenho geral;
- desempenho em casa;
- gols marcados em casa;
- gols sofridos em casa.

VISITANTE:
- desempenho geral;
- desempenho fora;
- gols marcados fora;
- gols sofridos fora.

Quando houver dados suficientes, o modelo deve dar maior peso:

- ao desempenho do mandante em casa;
- ao desempenho do visitante fora.

Não utilizar apenas a média geral das equipes.

==================================================
4. CONFRONTOS DIRETOS

Solicitar os últimos 5 confrontos diretos.

Permitir:
- 5;
- 10;
- 15 confrontos.

Registrar:
- placar;
- mando;
- competição;
- data.

Os confrontos diretos NÃO devem dominar o modelo.

Utilizar peso menor para H2H, pois:
- amostra normalmente pequena;
- escalações mudam;
- técnicos mudam;
- contexto muda;
- força das equipes muda.

O sistema deve permitir configurar o peso do H2H.

Valor padrão sugerido:
10% a 20%.

==================================================
5. QUALIDADE DOS ADVERSÁRIOS
==================================================

Se possível, incorporar a força dos adversários.

Exemplo:

Não tratar:
Equipe A 3x0 Equipe fraca

da mesma maneira que:

Equipe A 3x0 Equipe forte.

Se houver ranking/Elo disponível, utilizar Elo ou rating de força.

Caso não exista, permitir que o usuário informe manualmente um rating.

O modelo deve ser capaz de ajustar:
- gols marcados;
- gols sofridos;

pela força do adversário.

==================================================
6. DADOS OPCIONAIS, MAS ALTAMENTE RECOMENDADOS
==================================================

Solicitar, quando disponíveis:

- xG;
- xGA;
- finalizações;
- finalizações no alvo;
- posse;
- escanteios;
- cartões;
- gols esperados por jogo;
- desempenho no primeiro tempo;
- desempenho no segundo tempo.

xG deve ter prioridade sobre gols reais quando houver amostra suficiente.

O sistema não deve exigir xG para funcionar.

Deve existir um modo:

"BÁSICO"

e um modo:

"AVANÇADO"

==================================================
7. DESFALQUES E ESCALAÇÕES
==================================================

Solicitar:

- jogadores lesionados;
- suspensos;
- poupados;
- dúvida;
- provável escalação;
- escalação confirmada.

Permitir classificar impacto do jogador:

- baixo;
- médio;
- alto;
- muito alto.

Idealmente, criar um rating de impacto.

Exemplo:

Ausência de principal atacante:
reduzir expectativa de gols da equipe.

Ausência de principal zagueiro:
aumentar expectativa de gols do adversário.

Não inventar impacto quando não houver informação confiável.

Se os dados não forem fornecidos, informar:

"Não considerado no modelo."

==================================================
8. MODELO ESTATÍSTICO
==================================================

Implementar inicialmente:

MODELO 1:
Poisson independente.

Estimar:

lambda_home
lambda_away

A partir de:

- ataque do mandante;
- defesa do mandante;
- ataque do visitante;
- defesa do visitante;
- mando;
- forma recente;
- força dos adversários;
- H2H;
- xG;
- desfalques.

Gerar matriz de probabilidades de placares.

Depois implementar, se possível:

MODELO 2:
Dixon-Coles.

O Dixon-Coles deve ser utilizado para corrigir especialmente placares baixos:

0x0
1x0
0x1
1x1

Quando possível, utilizar Dixon-Coles como modelo principal e Poisson como modelo de referência.

==================================================
9. DISTRIBUIÇÃO DOS GOLS
==================================================

A aplicação deve gerar:

P(total de gols = 0)
P(total de gols = 1)
P(total de gols = 2)
P(total de gols = 3)
P(total de gols = 4)
P(total de gols = 5)
P(total de gols >= 6)

A partir disso calcular:

Over/Under:

0.5
1.5
2.5
3.5
4.5
5.5

Nunca calcular Over/Under de forma independente da matriz de placares.

Todos os mercados devem derivar do mesmo modelo de distribuição.

==================================================
10. BTTS
==================================================

Calcular:

P(BTTS SIM)
P(BTTS NÃO)

Não utilizar uma fórmula independente que contradiga a matriz de placares.

BTTS deve ser derivado da distribuição conjunta:

BTTS SIM =
P(home >= 1 E away >= 1)

==================================================
11. 1X2
==================================================

Calcular:

P(Home Win)
P(Draw)
P(Away Win)

A soma deve ser exatamente:

100%

ou 1.0.

Se houver arredondamento, corrigir apenas na apresentação.

==================================================
12. HANDICAP ASIÁTICO
==================================================

Implementar suporte a:

- 0
- -0.25
- -0.5
- -0.75
- -1
- -1.25
- -1.5
- +0.25
- +0.5
- +0.75
- +1
- +1.25
- +1.5

etc.

Calcular corretamente:

- vitória;
- meia vitória;
- empate/devolução;
- meia derrota;
- derrota;

dependendo da linha.

Não tratar handicap asiático como mercado 1X2.

A aplicação deve mostrar:

Probabilidade de ganhar integralmente
Probabilidade de meia vitória
Probabilidade de push/devolução
Probabilidade de meia derrota
Probabilidade de derrota

e calcular EV corretamente.

==================================================
13. ENTRADA DAS ODDS
==================================================

O usuário deverá poder cadastrar várias casas.

Exemplo:

BET365
BETANO
ESTRELABET
SUPERBET
1XBET
BETESPORT
BETNACIONAL
etc.

Não limitar a essas casas.

Para cada mercado registrar:

Casa
Mercado
Linha
Odd
Data/hora

Exemplo:

BETANO
Over 2.5
2.35

BET365
Under 2.5
1.62

O sistema deve sempre identificar:

MELHOR ODD DISPONÍVEL.

==================================================
14. PROBABILIDADE IMPLÍCITA
==================================================

Calcular:

Probabilidade implícita = 1 / odd

Mas NÃO utilizar essa probabilidade diretamente como probabilidade real do mercado.

Para mercados mutuamente exclusivos:

1X2
Over/Under
BTTS

remover a margem da casa.

Exemplo:

odd_home
odd_draw
odd_away

Calcular:

raw_home = 1 / odd_home
raw_draw = 1 / odd_draw
raw_away = 1 / odd_away

overround =
raw_home + raw_draw + raw_away

Normalizar:

market_home =
raw_home / overround

market_draw =
raw_draw / overround

market_away =
raw_away / overround

Isso gera a estimativa de mercado sem margem.

==================================================
15. CONSENSO ENTRE CASAS
==================================================

Não utilizar somente uma casa.

Calcular o consenso do mercado.

Quando possível:

- retirar outliers;
- calcular média ponderada;
- utilizar mediana;
- identificar melhor odd;
- calcular dispersão entre casas.

Mostrar:

Consenso do mercado
Melhor odd
Pior odd
Desvio entre casas

Se uma casa estiver muito distante das demais, marcar:

"ODD OUTLIER"

==================================================
16. MODELO PRÓPRIO VS MERCADO
==================================================

Esta é uma das partes MAIS IMPORTANTES do sistema.

Para cada mercado mostrar:

PROBABILIDADE DO MODELO

PROBABILIDADE DO MERCADO

DIFERENÇA EM PONTOS PERCENTUAIS

Exemplo:

Modelo:
46,5%

Mercado:
41,3%

Diferença:
+5,2 p.p.

Isso significa que o modelo é mais otimista que o mercado.

==================================================
17. CALIBRAÇÃO DO MODELO
==================================================

NUNCA assumir automaticamente que o modelo próprio está correto.

Criar um modelo híbrido:

Probabilidade final =
peso_modelo × prob_modelo
+
peso_mercado × prob_mercado

Os pesos NÃO devem ser fixos obrigatoriamente.

Começar com:

60% modelo
40% mercado

mas permitir calibração.

Quando existir histórico suficiente de previsões, determinar os pesos automaticamente através de:

- Brier Score;
- Log Loss;
- calibração probabilística;
- isotonic regression;
- Platt scaling, quando aplicável.

O objetivo é descobrir se o modelo próprio historicamente é mais ou menos confiável que o mercado.

==================================================
18. SHRINKAGE / REGRESSÃO À MÉDIA
==================================================

Se a amostra for pequena, reduzir a confiança do modelo.

Exemplo:

10 jogos:
menor confiança.

30 jogos:
maior confiança.

100+ jogos:
maior estabilidade.

Quanto menor a amostra, maior o peso do mercado.

O sistema deve calcular um:

MODEL CONFIDENCE SCORE

de 0 a 100.

==================================================
19. EV — VALOR ESPERADO
==================================================

Calcular:

EV = (probabilidade_final × odd) - 1

Exibir em porcentagem.

Exemplo:

Probabilidade:
46%

Odd:
2.40

EV =
0.46 × 2.40 - 1

=
+10,4%

==================================================
20. ODD JUSTA
==================================================

Calcular:

Odd justa = 1 / probabilidade_final

Exemplo:

Probabilidade:
44%

Odd justa:
2.27

Se mercado:
2.40

então existe potencial value.

==================================================
21. MARGEM DE SEGURANÇA
==================================================

Não recomendar uma aposta somente porque:

EV > 0.

Criar:

VALUE EDGE =
probabilidade_modelo -
probabilidade_implícita_mercado

E também:

ODDS EDGE =
odd_disponível -
odd_justa

Exigir uma margem mínima configurável.

Padrão:

EV mínimo:
+3%

Value edge mínimo:
+2 pontos percentuais

Abaixo disso:
"EV marginal"

==================================================
22. INCERTEZA DO MODELO
==================================================

Toda probabilidade deve possuir intervalo de confiança ou intervalo de incerteza.

Exemplo:

Over 2.5:
46%

intervalo:
42%–50%

Se a odd exige 42%:

o sistema deve reconhecer que o value é frágil.

Criar:

ROBUST VALUE

quando o limite inferior da estimativa ainda apresenta EV positivo.

Exemplo:

Probabilidade estimada:
46%

intervalo:
44–48%

odd:
2.35

Se mesmo 44% gerar EV positivo:

ROBUST VALUE.

==================================================
23. CORRELAÇÃO ENTRE MERCADOS
==================================================

NUNCA considerar os mercados como eventos independentes quando não forem.

Exemplos:

Over 2.5
e
BTTS SIM

são correlacionados.

Grêmio vence
e
Grêmio over 1.5

também são correlacionados.

Grêmio vence
e
São Paulo vence

são mutuamente exclusivos.

O sistema deve construir a correlação a partir da matriz de placares.

Quando possível, calcular a probabilidade conjunta dos mercados usando a distribuição de placares.

Isso é FUNDAMENTAL para gerar bilhetes múltiplos corretamente.

==================================================
24. BILHETES SIMPLES
==================================================

Primeiro gerar:

TOP SINGLE BETS

Ordenar por:

1. EV;
2. robustez;
3. confiança;
4. liquidez/qualidade do mercado;
5. divergência do consenso.

Categorias:

🟢 VALUE FORTE
EV >= 8%

🟢 VALUE MODERADO
EV 4%–8%

🟡 VALUE MARGINAL
EV 2%–4%

⚪ NEUTRO
EV -2% a +2%

🔴 SEM VALUE
EV < -2%

Esses limites devem ser configuráveis.

==================================================
25. BILHETES COMBINADOS
==================================================

Criar um gerador de combinações.

Exemplos:

Bilhete conservador:
- Grêmio ou empate
- Over 1.5

Bilhete moderado:
- Grêmio empate anula
- Over 1.5

Bilhete agressivo:
- Grêmio vence
- Over 2.5

Porém:

NÃO combinar mercados simplesmente multiplicando probabilidades individuais.

Calcular a probabilidade conjunta através da matriz de placares ou simulação Monte Carlo.

==================================================
26. EV DO BILHETE
==================================================

Para uma múltipla:

Odd combinada =
odd1 × odd2 × odd3

Mas:

Probabilidade combinada NÃO deve ser:

p1 × p2 × p3

se houver correlação.

Calcular:

P(evento A E evento B E evento C)

a partir do modelo conjunto.

Então:

EV =
P(combinação) × odd_combinada - 1

==================================================
27. EV NÃO É SUFICIENTE PARA RANQUEAR BILHETES
==================================================

Criar um SCORE FINAL.

Exemplo:

VALUE SCORE =
40% EV
20% confiança do modelo
15% robustez
10% qualidade dos dados
10% vantagem sobre consenso
5% risco/variância

Permitir ajuste desses pesos.

O ranking final deve mostrar:

- Score;
- EV;
- probabilidade;
- odd;
- odd justa;
- confiança;
- risco;
- correlação.

==================================================
28. CATEGORIAS DE BILHETES
==================================================

Gerar automaticamente:

A) CONSERVADOR

Maior probabilidade.

Priorizar:
- dupla chance;
- Over 0.5;
- Over 1.5;
- Under 4.5;
- handicap protegido.

Não aceitar EV negativo apenas para aumentar probabilidade.

B) EQUILIBRADO

Combinar:
- probabilidade razoável;
- EV positivo;
- risco moderado.

C) VALUE

Priorizar EV.

D) AGRESSIVO

Aceitar maior variância:
- Over 3.5;
- placares;
- handicap mais agressivo;
- combinações.

==================================================
29. GESTÃO DE BANCA
==================================================

Adicionar módulo opcional.

Permitir informar:

Banca:
R$ 1.000

O sistema calcula stake sugerida usando:

Kelly Criterion.

Porém utilizar:

- Kelly completo;
- 1/2 Kelly;
- 1/4 Kelly.

Padrão:

1/4 Kelly.

Nunca recomendar percentual excessivo da banca.

Criar limite configurável:

stake máxima por aposta:
exemplo 2%.

==================================================
30. EV NEGATIVO DEVE SER MOSTRADO
==================================================

Não esconder apostas ruins.

Mostrar:

"EV negativo"

e explicar:

"Apesar da probabilidade ser alta, a odd não remunera adequadamente o risco."

Isso é importante para educação estatística.

==================================================
31. ALERTA CONTRA FALSO VALUE
==================================================

Se:

modelo:
55%

mercado:
45%

mas o modelo possuir baixa confiança:

mostrar:

"Possível falso value — divergência elevada em relação ao consenso."

Não recomendar automaticamente.

==================================================
32. EXEMPLO BASEADO NO CASO GRÊMIO X SÃO PAULO
==================================================

Utilizar o seguinte caso como teste automatizado.

Dados aproximados:

Grêmio últimos 10:
13 gols marcados
15 sofridos

São Paulo últimos 10:
10 gols marcados
14 sofridos

H2H recentes:
São Paulo 7 gols
Grêmio 5 gols

Modelo inicial aproximado:
lambda Grêmio ≈ 1.55
lambda São Paulo ≈ 1.15

Total:
≈ 2.70 gols

O sistema deve ser capaz de produzir resultados próximos a:

Grêmio:
≈ 46%
Empate:
≈ 25%
São Paulo:
≈ 28%

Over 1.5:
≈ 75%

Over 2.5:
≈ 50%

Over 3.5:
≈ 29%

BTTS:
≈ 54%

IMPORTANTE:

Esses números são apenas dados de teste.

O sistema NÃO deve hardcodá-los.

==================================================
33. EXEMPLO DE ODDS PARA TESTE
==================================================

Utilizar também como fixture:

1X2:

Grêmio:
2.40

Empate:
3.18

São Paulo:
3.60

Over/Under:

Over 1.5:
1.45

Under 1.5:
2.85

Over 2.5:
2.36

Under 2.5:
1.62

Over 3.5:
4.50

Under 3.5:
1.23

BTTS:

SIM:
2.00

NÃO:
1.80

O sistema deve calcular:

probabilidade implícita;
overround;
probabilidade de mercado sem margem;
odd justa;
EV;
value edge;
modelo híbrido.

==================================================
34. INTERFACE
==================================================

Criar dashboard moderno.

Tela 1:

NOVA ANÁLISE

Campos:

Mandante
Visitante
Data
Competição
Estádio
Mando confirmado?

Botão:

"INICIAR ANÁLISE"

==================================================
35. TELA DE DADOS
==================================================

Abas:

FORMA RECENTE
MANDANTE/VISITANTE
H2H
xG
DESFALQUES
ESCALAÇÕES
ODDS

Permitir importar dados por:

- formulário;
- CSV;
- JSON;
- colagem de texto;
- futuramente API.

==================================================
36. TELA DE RESULTADOS
==================================================

Mostrar no topo:

MANDANTE x VISITANTE

Probabilidade final:

MANDANTE:
XX%

EMPATE:
XX%

VISITANTE:
XX%

Depois:

TOTAL ESPERADO DE GOLS:
X.XX

==================================================
37. MATRIZ DE PLACARES
==================================================

Mostrar tabela:

          Visitante
          0    1    2    3    4
Casa 0
     1
     2
     3
     4

Cada célula deve mostrar:

probabilidade do placar.

Permitir clicar no placar.

==================================================
38. PAINEL DE MERCADOS
==================================================

Criar cards:

1X2
OVER/UNDER
BTTS
HANDICAP
PLACARES

Cada mercado deve mostrar:

Modelo
Mercado
Odd
Odd justa
EV
Confiança
Score

==================================================
39. RANKING FINAL
==================================================

Criar tabela:

RANK
MERCADO
ODD
PROBABILIDADE
ODD JUSTA
EV
VALUE EDGE
CONFIANÇA
RISCO
SCORE

Exemplo:

1
Over 2.5
2.36
46%
2.17
+8.6%
+4.2pp
78
Médio
87

==================================================
40. EXPLICAÇÃO DA RECOMENDAÇÃO
==================================================

A aplicação deve explicar em linguagem natural:

"Over 2.5 foi selecionado porque:

- o modelo estima XX%;
- o mercado estima XX%;
- a odd disponível é XX;
- a odd justa é XX;
- EV estimado é XX%;
- a divergência para o consenso é XX;
- confiança do modelo é XX;
- risco é XX."

Não apenas mostrar números.

==================================================
41. AUDITORIA E HISTÓRICO
==================================================

Salvar todas as previsões.

Para cada partida:

- previsão;
- odds;
- horário;
- modelo;
- resultado real;
- ROI;
- Brier Score;
- Log Loss;
- CLV;
- EV previsto;
- EV realizado;
- erro de previsão.

Isso permitirá avaliar se o modelo realmente funciona.

==================================================
42. BACKTESTING
==================================================

Criar módulo de backtesting.

Permitir selecionar:

últimos 30 jogos
últimos 100
últimos 500
última temporada
últimas 3 temporadas

Calcular:

- ROI;
- yield;
- hit rate;
- Brier Score;
- Log Loss;
- drawdown;
- Sharpe Ratio, se apropriado;
- CLV;
- EV médio;
- número de apostas;
- taxa de acerto.

IMPORTANTE:

Nunca avaliar o modelo somente pela taxa de acerto.

==================================================
43. CLV — CLOSING LINE VALUE
==================================================

Se houver odds de abertura e fechamento:

calcular CLV.

Exemplo:

Odd apostada:
2.40

Odd de fechamento:
2.20

O sistema deve reconhecer que a aposta foi feita a um preço melhor que o fechamento.

Adicionar isso à avaliação do modelo.

==================================================
44. EV REAL VS EV ESTIMADO
==================================================

Distinguir:

EV previsto

de:

resultado realizado.

Uma aposta pode perder e ainda ter sido uma boa aposta.

Uma aposta pode ganhar e ainda ter sido uma aposta ruim.

O sistema deve deixar isso explícito.

==================================================
45. MONTE CARLO
==================================================

Implementar simulação Monte Carlo como método opcional.

Executar, por exemplo:

100.000 simulações

por partida.

Usar Monte Carlo para validar:

- 1X2;
- Over/Under;
- BTTS;
- handicap;
- combinações.

Comparar:

Poisson
Dixon-Coles
Monte Carlo

Se os modelos divergirem muito:

reduzir confiança.

==================================================
46. DETECÇÃO DE DIVERGÊNCIA
==================================================

Criar indicador:

MODEL DISAGREEMENT.

Se:

Poisson:
52%

Dixon-Coles:
48%

Mercado:
40%

há divergência moderada.

Se:

Poisson:
60%

Dixon-Coles:
43%

Mercado:
39%

há divergência elevada.

Nesse caso:

reduzir confiança.

==================================================
47. EV ROBUSTO
==================================================

Criar:

EV CENTRAL

EV PESSIMISTA

EV OTIMISTA

Exemplo:

EV central:
+8%

EV pessimista:
+1%

EV otimista:
+15%

Isso é muito mais útil do que mostrar somente um EV.

==================================================
48. DADOS AUSENTES
==================================================

Nunca inventar dados.

Se faltar:

xG:
informar "xG não fornecido".

Desfalques:
"Não considerados".

Handicap:
"Mercado não informado".

A aplicação deve continuar funcionando com os dados disponíveis.

==================================================
49. API FUTURA
==================================================

Projetar arquitetura preparada para futuramente receber:

- API-Football;
- Sportmonks;
- Opta;
- StatsBomb;
- The Odds API;
- outras APIs.

Separar:

DATA PROVIDERS

do:

STATISTICAL ENGINE.

==================================================
50. ARQUITETURA
==================================================

Criar arquitetura modular.

Sugestão:

Frontend:
React + TypeScript / Next.js

Backend:
Python + FastAPI

Motor estatístico:
Python

Banco:
PostgreSQL

ORM:
SQLAlchemy ou equivalente.

O motor estatístico deve ser independente da interface.

Estrutura sugerida:

/frontend
/backend
/statistics
/models
/market
/odds
/simulation
/backtesting
/risk
/database

==================================================
51. TESTES AUTOMATIZADOS
==================================================

Criar testes para:

- Poisson;
- Dixon-Coles;
- 1X2;
- Over/Under;
- BTTS;
- handicap asiático;
- odds;
- overround;
- EV;
- Kelly;
- combinações;
- correlação.

Criar fixtures com o exemplo Grêmio x São Paulo.

==================================================
52. REGRAS IMPORTANTES
==================================================

REGRA 1:

Nunca recomendar aposta simplesmente porque possui maior probabilidade.

REGRA 2:

Nunca recomendar aposta simplesmente porque possui maior EV.

REGRA 3:

Sempre comparar com o mercado.

REGRA 4:

Sempre calcular odd justa.

REGRA 5:

Sempre retirar margem do mercado quando possível.

REGRA 6:

Considerar correlação.

REGRA 7:

Considerar incerteza.

REGRA 8:

Quanto menor a amostra, menor a confiança.

REGRA 9:

Não inventar dados.

REGRA 10:

Não esconder apostas com EV negativo.

REGRA 11:

Não tratar resultado individual como prova de qualidade do modelo.

REGRA 12:

Avaliar o sistema através de backtesting.

==================================================
53. RESULTADO FINAL ESPERADO
==================================================

Ao clicar:

"GERAR BILHETES"

o sistema deverá apresentar algo como:

----------------------------------------
BILHETE CONSERVADOR
----------------------------------------

1. Mercado: Grêmio ou Empate
Odd: X.XX
Probabilidade: XX%
EV: +X.X%
Risco: Baixo

2. Mercado: Over 1.5
Odd: X.XX
Probabilidade: XX%
EV: +X.X%

Probabilidade conjunta:
XX%

Odd combinada:
X.XX

EV do bilhete:
+X.X%

----------------------------------------
BILHETE EQUILIBRADO
----------------------------------------

...

----------------------------------------
BILHETE VALUE
----------------------------------------

...

----------------------------------------
BILHETE AGRESSIVO
----------------------------------------

...

Para cada bilhete mostrar:

- probabilidade;
- odd;
- odd justa;
- EV;
- risco;
- confiança;
- correlação;
- justificativa.

==================================================
54. NÃO OTIMIZAR PARA "ACERTAR MAIS"
==================================================

Este é um requisito fundamental.

O objetivo do sistema NÃO é maximizar:

taxa de acerto.

O objetivo é encontrar apostas com:

VALOR ESPERADO POSITIVO

e boa relação:

RETORNO / RISCO / INCERTEZA.

Uma aposta de 40% de probabilidade a odd 3.00 pode ser melhor que uma aposta de 80% a odd 1.10.

O sistema deve ensinar e demonstrar essa diferença.

==================================================
55. IMPLEMENTAÇÃO
==================================================

Não entregue somente pseudocódigo.

Implemente a aplicação funcional.

Antes de começar:

1. apresente arquitetura;
2. apresente modelo de dados;
3. apresente fórmulas estatísticas;
4. apresente fluxo de cálculo;
5. apresente plano de implementação.

Depois implemente.

O código deve ser:
- modular;
- tipado;
- testável;
- documentado;
- preparado para produção.

Ao terminar, forneça instruções completas para:

- instalação;
- configuração;
- banco;
- variáveis de ambiente;
- execução local;
- execução em produção;
- testes;
- build.

==================================================
56. PRIORIDADE DE IMPLEMENTAÇÃO
==================================================

Se não for possível implementar tudo de uma vez, implemente nesta ordem:

FASE 1:
- cadastro de partida;
- resultados recentes;
- Poisson;
- matriz de placares;
- 1X2;
- Over/Under;
- BTTS.

FASE 2:
- odds;
- múltiplas casas;
- overround;
- odd justa;
- EV;
- ranking.

FASE 3:
- Dixon-Coles;
- modelo híbrido mercado + modelo;
- confiança;
- incerteza.

FASE 4:
- handicap asiático;
- combinações;
- correlação;
- Monte Carlo.

FASE 5:
- backtesting;
- Brier;
- Log Loss;
- CLV;
- calibração automática.

FASE 6:
- APIs externas;
- atualização automática de odds;
- atualização automática dos resultados.

==================================================
57. PRINCÍPIO ESTATÍSTICO FINAL
==================================================

O sistema deve seguir esta cadeia:

DADOS
↓
LIMPEZA
↓
FORMA RECENTE
↓
MANDANTE/VISITANTE
↓
FORÇA DOS ADVERSÁRIOS
↓
xG, quando disponível
↓
DESFALQUES
↓
POISSON / DIXON-COLES
↓
MATRIZ DE PLACARES
↓
PROBABILIDADES DOS MERCADOS
↓
CONSENSO DAS CASAS
↓
REMOÇÃO DA MARGEM
↓
MODELO HÍBRIDO
↓
ODD JUSTA
↓
EV
↓
INCERTEZA
↓
CORRELAÇÃO
↓
RISCO
↓
RANKING
↓
GERAÇÃO DE BILHETES

O objetivo é criar um verdadeiro MOTOR DE DECISÃO ESTATÍSTICA PARA MERCADOS DE FUTEBOL, e não simplesmente uma calculadora de probabilidades.

A aplicação deve ser capaz de responder:

"Entre todos os mercados disponíveis para esta partida, qual apresenta a melhor relação entre probabilidade estimada, preço disponível, valor esperado, robustez e risco?"

E também:

"Qual combinação de mercados apresenta o melhor EV conjunto, considerando a correlação entre eles?"

Essa deve ser a principal finalidade do sistema.
