Antes de qualquer tarefa, leia `docs/brief.md`. Ele é a fonte do escopo, das decisões e do plano.

# Batalha de código

Jogo web de luta por turnos. Devs colam bots em JavaScript, a luta é simulada de forma determinística e o replay mostra o resultado.

## Stack

- TypeScript, PixiJS e Vite (build e dev server).
- QuickJS em WASM (`quickjs-emscripten`) dentro de um Web Worker.
- Motor (`simular`) separado do player e do render.
- Testes com Vitest. Rode `npm test` e `npm run typecheck` antes de cada commit.

## Mapa do código

- `src/motor/`: simulação pura (`passo`, `lutar`, `simular`), regras, rng, balanceamento. Não importa nada do navegador.
- `src/sandbox/`: QuickJS. `sandbox.ts` não depende do navegador (os testes usam a variante Node); `worker.ts` usa a variante do navegador.
- `src/replay/`: `player.ts` (escolhe o frame), `eventos.ts` (derivados dos estados), `render.ts` (PixiJS).
- `src/duelo/`: melhor de 3.
- `src/docs/`: aba "Golpes e API". Tabelas vêm de `FRAME_DATA` e `troca()`; os exemplos são testados na sandbox.

## Regras de construção

Estas regras valem para todo código. Quebrar uma delas quebra o determinismo ou o replay.

**Simulação**
- Passo fixo de 60 Hz. O tempo é contado em frames (`estado.frame`), nunca no relógio. Nada de `Date.now()` ou `performance.now()` no motor.
- Acaso só pelo `rng()` com semente, um por dev. Nunca `Math.random()` no motor.
- Em cada frame, verificar todos os acertos e só depois aplicar. A ordem da lista não decide trocas.
- Hit stop faz parte da simulação. Os dois lutadores congelam juntos.

**Código dos devs**
- QuickJS dentro de um Web Worker, com API em lista branca (estado, rng, golpes).
- Ao criar a VM, troque `Math.random` pelo `rng()` do dev e `Date` pelo frame. O QuickJS **tem** os dois por padrão.
- Limite por instruções, não por tempo. Limite de memória fixo. Estourou, o turno vale "nada".

**Replay e render**
- Três peças: `simular(log)` calcula os estados; o player só escolhe qual frame mostrar (pelo tempo, com acumulador); o render desenha.
- O render é puro: lê o estado, nunca o muda, nunca chama `rng()` nem `Math.random()`.
- O log guarda semente, códigos, decisões e a versão do motor.
- Mudou frame data, regra do `passo` ou limite da sandbox? Suba `VERSAO_MOTOR` em `src/motor/regras.ts`: o resultado das lutas antigas muda.

**Balanceamento**
- Golpe punível quando defendido: startup do golpe mais rápido do oponente ≤ ativo + recovery − blockstun (golpe bloqueado no 1º frame ativo). Com igual, pune. Use `punivel()` de `src/motor/regras.ts`.
- Golpe novo passa pelo teste do valor esperado. Se dominar, corrija pelo risco (recovery, startup) antes do dano.

## Fora do escopo do MVP

Contas, pontos, modos hacker e detetive, live code, editor estilo VS Code e arte própria. Ideia nova só entra depois do teste com os amigos.

## Como falar com o Bruno

- Em português. A ação primeiro, frases curtas, no máximo 5 itens por lista.
- Uma pergunta por vez, com opções.
- Não concorde por educação: aponte furos com o motivo.
- Na revisão de código, aponte com cuidado: troca de relógio por `estado.frame`, de `Math.random` por `rng()`, o papel do player no replay (só escolhe o frame) e a borda na conta do golpe punível.
