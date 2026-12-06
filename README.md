# Batalha de código

Jogo web de luta por turnos em que devs escrevem bots em JavaScript que lutam entre si, com simulação determinística e replay.

## Como rodar

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostra (padrão: http://localhost:5173). Cole um bot em cada lado e clique em **Lutar round 1**. O duelo é melhor de 3: entre os rounds, veja o replay e ajuste o código.

| Comando | O que faz |
|---|---|
| `npm run dev` | Página com servidor de desenvolvimento |
| `npm test` | Testes (determinismo, sandbox, triângulo, balanceamento, player, duelo) |
| `npm run luta -- aleatorio punidor 42` | Luta de bots fixos no console (bot 1, bot 2, semente) |
| `npm run build` | Checagem de tipos e build de produção em `dist/` |

## O bot

```js
// Roda sempre que seu lutador está livre.
function decidir(visao) {
  const { eu, oponente, golpes, frame } = visao;
  if (oponente.fase === "recovery" && oponente.restante >= golpes.ataque.startup) return "ataque";
  return rng() < 0.5 ? "defesa" : "agarrao";
}
```

- Devolva `"ataque"`, `"agarrao"`, `"defesa"` ou `"esperar"`.
- Triângulo: ataque vence agarrão, agarrão vence defesa, defesa vence ataque.
- Acaso só por `rng()` (ou `Math.random()`, que vira o mesmo rng). `Date.now()` devolve o frame.
- Erro, CPU ou memória estourada: o turno vale `"esperar"`.

## Estrutura

- `src/motor/`: simulação pura. `passo`, `lutar`, `simular(log)`, frame data, rng, balanceamento.
- `src/sandbox/`: QuickJS (WASM) num Web Worker, com limites de instruções e de memória.
- `src/replay/`: player (escolhe o frame), eventos e render com PixiJS.
- `src/duelo/`: melhor de 3 e semente de cada round.
- `src/docs/`: aba "Golpes e API" (tabelas geradas da frame data) e bots de exemplo.
- `src/main.ts`: a página.

## Stack

TypeScript, Vite, PixiJS, `quickjs-emscripten` e Vitest.

## Documentação

- [Brief](docs/brief.md): escopo, decisões, riscos, plano e critério de sucesso.
- [Nota da ideia](docs/ideia.md): origem e exploração.
- [CLAUDE.md](CLAUDE.md): regras para o Claude Code.
