---
tipo: brief
ideia: "[[Batalha de código JavaScript]]"
criado: "2026-12-06"
atualizado: "2026-12-06"
---

# Brief - Batalha de código JavaScript

> [!todo] Próxima ação
> Criar o repositório e o projeto TypeScript com PixiJS, com uma página que mostra um canvas vazio. Cerca de 1 hora.

## 1. Descrição do projeto

Jogo web de luta por turnos, no estilo YOMI Hustle, em que devs escrevem bots em JavaScript que lutam entre si, com simulação determinística e replay.

## 2. Contexto

### Objetivo

Um duelo competitivo entre devs: o código de um luta contra o código do outro, e a vitória fica clara na tela. Os similares (Screeps: Arena, Robocode, CodinGame) põem código contra código, mas nenhum tem cara de jogo de luta. Esse é o diferencial.

### Para quem

Devs. O primeiro grupo é o Bruno e 2 ou 3 devs que ele conhece.

### Núcleo

- O código de um dev contra o código de outro, com a vitória clara na tela.
- A luta precisa ser divertida sozinha. Modos e pontos são expansão.
- Duelo em melhor de 3 ou de 5. Entre rounds, o dev vê o replay e ajusta o código.

### Escopo do MVP

- Página local, sem servidor.
- Dois códigos colados, luta por turnos, replay.
- Golpes em triângulo: ataque vence agarrão, agarrão vence defesa, defesa vence ataque. As decisões do turno são simultâneas.
- Visual com placeholder: sprites grátis prontos ou formas com bons efeitos de impacto.
- Teste: o Bruno e os amigos, lado a lado.

### Fora do escopo

- Contas, pontos e apostas.
- Modos hacker e detetive, e o live code.
- Editor estilo VS Code. Um campo de texto com destaque simples basta.
- Arte própria e animação caprichada.
- Para decidir depois do MVP: só JavaScript ou várias linguagens; como o live code evita que vença quem digita mais rápido; a ordem das etapas seguintes.

### Decisões tomadas

**Simulação**
- Passo fixo de 1/60 s. O tempo da luta é contado em frames, nunca no relógio: 1 segundo = 60 frames.
- Código fixo: a luta inteira é simulada antes, e o render só reproduz. Live code, no futuro: simulada enquanto acontece.
- Acaso: cada dev recebe o próprio `rng()` na API, com semente derivada da luta.
- Em cada frame, verificar todos os acertos e só depois aplicar. Assim a ordem da lista não decide as trocas.
- Hit stop faz parte da simulação, e os dois lutadores congelam juntos.

**Código dos devs**
- Roda no QuickJS (WASM) com uma API restrita (estado, rng, golpes), dentro de um Web Worker. No servidor, no futuro, o worker vira `worker_threads`.
- Dentro do QuickJS, `Math.random` vira o `rng()` do dev e `Date.now` vira o frame.
- Limite por instruções, não por tempo. Limite de memória fixo e igual em todo lugar. Estourou, o turno vale "nada".

**Replay e desenho**
- Log de entradas (semente, códigos, decisões) com a versão do motor. As versões antigas continuam rodando, e o resultado fica guardado separado.
- Replay em 3 peças: `simular` calcula os estados, o player escolhe o frame pelo tempo (com acumulador) e o render desenha.
- O render é uma função pura: lê o estado, nunca o muda, e nunca chama `rng()` nem `Math.random()`.
- PixiJS desde o início. Game feel: partículas mostram onde, tremor mostra quanto e hit stop mostra quando.

**Balanceamento**
- Golpe forte paga com risco: recovery longo, punível quando defendido.
- Punível: o startup do golpe mais rápido do oponente é menor que recovery − blockstun.
- Cada golpe novo passa pelo teste do valor esperado, com o oponente defendendo pouco e muito. Se vencer sempre, é estratégia dominante: corrigir pelo risco (recovery, startup) antes do dano.

### Riscos e mitigação

| Risco | Mitigação |
|---|---|
| Código alheio trava a página ou quebra o determinismo | QuickJS dentro de um worker, API em lista branca, limite de instruções e de memória, acaso só pelo `rng()` com semente |
| Uma estratégia domina e todos copiam | Triângulo de golpes com decisões simultâneas e teste do valor esperado em cada golpe |
| Escopo cresce e o MVP não sai | Lista de fora do escopo. Ideia nova só entra depois do teste |
| Pontos com valor real viram aposta | Pontos sem compra, sem saque e sem troca. O saldo volta a 10 pontos uma vez por mês |

### Recursos e stack

- TypeScript, PixiJS, QuickJS em WASM (`quickjs-emscripten`) e Web Worker.
- Motor separado do desenho.
- Custo zero no MVP: roda local, com sprites grátis.
- Base de estudo: Trilha - Jogo de luta com código, no vault study-programming (MAPA - Desenvolvimento de jogos).

### Ideias conectadas

- [[Batalha de IAs estilo videogame]]: camada visual de batalha empolgante.
- [[Luta musical estilo AMV]]: pode dividir o motor de luta e o game feel.

## 3. Plano

### Primeiras 3 ações

1. Criar o repositório e o projeto TypeScript com PixiJS, com uma página que mostra um canvas vazio. Cerca de 1 hora.
2. Escrever o motor mínimo, sem visual: estado, passo fixo, 2 lutadores, os 3 golpes do triângulo com frame data e `simular(log)` devolvendo os estados.
3. Testar o determinismo: rodar a mesma luta duas vezes, com a mesma semente, e comparar os estados frame a frame.

### Marcos

1. **Motor:** 2 bots fixos lutando no console, com o determinismo testado. 1 fim de semana.
2. **Sandbox:** QuickJS num worker, com a API, os limites e 2 campos de texto para colar o código. 1 fim de semana.
3. **Replay:** PixiJS com player (play, pausa, câmera lenta), sprites placeholder e game feel básico. 1 a 2 fins de semana.
4. **Duelo:** melhor de 3 com ajuste de código entre rounds, e a tabela de frame data passando no teste do valor esperado. 1 fim de semana.
5. **Teste com os amigos:** uma noite de lutas lado a lado.

### Critério de sucesso

Numa noite, o Bruno e 2 amigos colam seus bots, lutam em melhor de 3 e ajustam o código entre os rounds. O replay mostra por que cada um perdeu, e a mesma semente reproduz a mesma luta.
