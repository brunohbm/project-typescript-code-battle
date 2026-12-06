# Batalha de código

Jogo web de luta por turnos em que devs escrevem bots em JavaScript que lutam entre si, com simulação determinística e replay.

## O que tem no MVP

- Página local, sem servidor.
- Dois códigos colados, luta por turnos, replay.
- Golpes em triângulo: ataque > agarrão > defesa > ataque, com decisões simultâneas.
- Visual placeholder com game feel: partículas, tremor e hit stop.

## Como rodar

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostra (padrão: http://localhost:5173).

Luta de bots fixos no console: `npm run luta -- aleatorio punidor 42` (bot 1, bot 2, semente). Bots: `agressivo`, `aleatorio`, `punidor`.

## Stack

- TypeScript, PixiJS e Vite.
- QuickJS em WASM (`quickjs-emscripten`) dentro de um Web Worker, para o código dos devs.
- Motor separado do desenho.

## Documentação

- [Brief](docs/brief.md): escopo, decisões, riscos, plano e critério de sucesso.
- [Nota da ideia](docs/ideia.md): origem e exploração.
- [CLAUDE.md](CLAUDE.md): regras para o Claude Code.
