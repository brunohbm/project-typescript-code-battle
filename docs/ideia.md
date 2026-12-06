---
tipo: ideia
estagio: pronta
destino:
categoria: jogo
tags:
- programacao
- hacker
- luta
- detetive
- multiplayer
interesse: 5
esforco: G
variacao_de: []
combina_com:
- "[[Batalha de IAs estilo videogame]]"
- "[[Luta musical estilo AMV]]"
depende_de: []
alternativa_a: []
fundida_em: []
fusao_candidata: []
brief: "[[Brief - Batalha de código JavaScript]]"
projeto:
criada:
atualizada: '2026-12-06'
---

> [!info] 📋 Pronta
> **Próximo passo:** iniciar o projeto. Peça ao Claude: "iniciar Batalha de código JavaScript".

## Semente

Criar um jogo onde códigos em JavaScript batalham entre si com base em lógicas diferentes,  tem também a opção de tentar fugir usando código, igual um hacker.

## O que é

Uma plataforma web onde devs escrevem a lógica de batalha em código e desafiam outros devs. Cada modo de jogo é uma batalha diferente que usa lógica para vencer. O editor de código fica no navegador, com recursos parecidos com um VS Code web.

Modos citados:
- **Luta / live code**: a pessoa codifica enquanto a luta acontece.
- **Luta / código fixo**: o dev guarda vários códigos e escolhe qual usar em cada desafio aceito.
- **Hacker**: um dev precisa fugir do outro via código.
- **Detetive**: um dev deixa pistas no código.

Pontos: todo dev começa com um saldo e aposta quanto quiser na batalha. Quem ganha leva os pontos do outro. Também há batalhas sem pontos, só por diversão.

## Problema ou desejo que atende

Duelo competitivo entre devs. Desafiar outro dev, apostar pontos e vencer pela lógica.

## Para quem

Devs. O primeiro grupo é o Bruno e 2 ou 3 devs que ele conhece.

## Núcleo

As três partes, construídas em etapas:
- Código de um dev contra o código de outro, com a vitória clara na tela.
- Vários modos de jogo baseados em lógica.
- Aposta de pontos entre devs.

## Primeira versão imaginada

Luta com código fixo, por turnos, no estilo Your Only Move Is Hustle. O código decide a ação de cada turno. A simulação roda os frames. É determinística: mesmo código, mesma luta, mesmo resultado, com replay.

## Referências e inspirações

- Visual: jogos de luta MUGEN e Your Only Move Is Hustle.
- Lógica da luta: métodos fixos de loop e frame, como na Unity e na Godot.
- Teoria de jogo: definição de Salen & Zimmerman e modelo clássico de Juul.
- Teoria da diversão: Theory of Fun (Raph Koster) e framework MDA.

## Perguntas em aberto

- Só JavaScript ou várias linguagens?
- No live code, como evitar que vença quem digita mais rápido em vez de quem pensa melhor?
- Em que ordem entram as etapas do núcleo?

## Exploração

### Problema
- Os similares põem código contra código, mas nenhum tem cara de jogo de luta.
- O diferencial é a luta estilo YOMI Hustle e MUGEN feita com código.

### Público
- Primeiro grupo: o Bruno e 2 ou 3 devs que ele conhece. Acesso direto.

### Núcleo
- Código de um dev contra o código de outro, com a vitória clara na tela.
- Modos e aposta de pontos são expansão, não núcleo.
- A luta precisa ser divertida sozinha.
- Duelo em melhor de 3 ou de 5. Entre rounds, o dev vê o replay e ajusta o código.

### Similares existentes
- [Screeps: Arena](https://sourceforge.net/app/screeps-arena/mac/): agentes em JavaScript contra código de outros jogadores, 1v1 · diferença: estratégia RTS, sem cara de jogo de luta.
- [Robocode](https://robocode-dev.github.io/tank-royale/articles/intro.html): tanques programados numa arena · diferença: o jogador não influencia a luta, visual simples.
- [CodinGame](https://x-team.com/blog/coding-games): desafios de código com multiplayer · diferença: foco em aprender, não em duelo direto.
- JavaScript Fight Club: citado em listas de jogos de código em JS · diferença: não verificado.

### MVP
- Página local, sem servidor.
- Dois códigos colados, luta por turnos, replay.
- Visual com placeholder: sprites grátis prontos ou formas com bons efeitos de impacto. Arte própria depois.
- Teste: o Bruno e os amigos, lado a lado.
- Prazo: 4 a 5 fins de semana (revisto em 2026-12-06 no brief; antes, 2 fins de semana, definido antes de entrarem a sandbox, o replay e o balanceamento).

### Fora do escopo
- Contas, pontos e apostas.
- Modos hacker e detetive, e o live code.
- Editor estilo VS Code. Um campo de texto com destaque simples basta.
- Arte própria e animação caprichada.

### Riscos
| Risco | Mitigação |
|---|---|
| Código alheio trava o navegador ou quebra o determinismo | QuickJS dentro de um worker, API em lista branca, limite de instruções e de memória, acaso só pelo rng() com semente |
| Uma estratégia domina e todos copiam | Golpes em pedra-papel-tesoura (ataque > agarrão > defesa > ataque). As decisões do turno são simultâneas |
| Escopo cresce e o MVP não sai | Lista de fora do escopo. Ideia nova só entra depois do teste |
| Pontos com valor real viram aposta | Pontos sem compra, sem saque e sem troca. O saldo volta a 10 pontos uma vez por mês |

### Esforço e recursos
- Esforço: G (visão inteira). O MVP leva 4 a 5 fins de semana (revisto em 2026-12-06).
- Stack: TypeScript + Canvas/PixiJS. Motor separado do desenho. Replay reproduz o log de frames.
- Lacunas: game feel, design de jogo de luta, Web Workers e sandbox, Canvas/PixiJS.
- Antes do MVP: trilha de estudo na tech-learning para essas lacunas.
- Custo: zero no MVP (local, sprites grátis).

### Modelo de ganho
- Não se aplica. Os pontos não têm valor real.

### Conexões
- Combina com [[Batalha de IAs estilo videogame]]: camada visual de batalha empolgante.
- Combina com [[Luta musical estilo AMV]]: pode dividir o motor de luta e o game feel.

### Decisões técnicas
Tomadas na trilha de estudo do vault de programação (Trilha - Jogo de luta com código).
- Passo fixo de 1/60 s. O tempo da luta é contado em frames, nunca no relógio.
- Código fixo: a luta inteira é simulada antes, e o render só reproduz o log. Live code: simulada enquanto acontece.
- Acaso: cada dev recebe o próprio `rng()` na API, com semente derivada da luta. Permite blefe, e um bot não mexe no acaso do outro.
- Replay: log de entradas com a versão do motor. As versões antigas continuam rodando, e o resultado (vencedor e pontos) fica guardado separado.
- Código dos devs: roda no QuickJS (WASM) com uma API restrita (estado, rng, golpes), dentro de uma thread separada: Web Worker no navegador, worker_threads no servidor Node. O limite é por instruções, não por tempo. Compilador próprio descartado.
- Dentro do QuickJS, Math.random vira o rng() do dev e Date.now vira o frame. Limite de memória fixo e igual em todo lugar (avaliação final da trilha, 2026-11-24).
- Em cada frame, verificar todos os acertos e só depois aplicar. Hit stop na simulação. Render puro, sem rng() nem Math.random(). PixiJS desde o início.
- Balanceamento: golpe forte paga com risco; teste do valor esperado em cada golpe; corrigir pelo risco antes do dano.

## Histórico

- 2026-09-30 · migrada da [[OLD LIST]] (seção Jogos) como 🌱 Semente.
- 2026-11-17 · escopo parcial a partir da descrição do Bruno: O que é, Referências e Perguntas em aberto.
- 2026-11-19 · combina com [[Batalha de IAs estilo videogame]].
- 2026-11-19 · 🌱 → 📝 Escopo inicial.
- 2026-11-19 · grilling rodada 1: Problema, Público, Núcleo, Similares.
- 2026-11-19 · grilling rodada 2: MVP, Fora do escopo.
- 2026-11-19 · grilling rodada 3: Riscos; visual do MVP ajustado para placeholder.
- 2026-11-19 · grilling rodada 4: Esforço, Modelo de ganho, Conexões.
- 2026-11-19 · combina com [[Luta musical estilo AMV]].
- 2026-11-19 · grilling: regra dos pontos definida; árvore completa.
- 2026-11-19 · 📝 → 🔥 Explorada.
- 2026-11-20 · decisões técnicas da trilha de estudo registradas na Exploração.
- 2026-11-20 · decisão técnica da sandbox registrada (QuickJS + API restrita + thread separada).
- 2026-12-06 · decisões da trilha concluída registradas (memória, render puro, balanceamento); risco do código alheio atualizado para limite por instruções.
- 2026-12-06 · prazo do MVP revisto de 2 para 4 a 5 fins de semana no brief.
- 2026-12-06 · 🔥 → 📋 Pronta. Brief: [[Brief - Batalha de código JavaScript]].
