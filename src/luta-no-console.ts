// Marco 1: dois bots fixos lutando no console.
// Uso: npm run luta -- [bot1] [bot2] [semente]

import { agressivo, aleatorio, punidor } from "./bots/exemplos";
import { FPS } from "./motor/regras";
import { lutar, simular } from "./motor/simular";
import type { Bot, Estado } from "./motor/tipos";

const BOTS: Record<string, Bot> = { agressivo, aleatorio, punidor };

const [nome1 = "aleatorio", nome2 = "punidor", sementeTexto = "42"] = process.argv.slice(2);
const bot1 = BOTS[nome1];
const bot2 = BOTS[nome2];
if (!bot1 || !bot2) {
  console.error(`Bots disponíveis: ${Object.keys(BOTS).join(", ")}`);
  process.exit(1);
}
const semente = Number(sementeTexto);

const { log, estados } = lutar([{ nome: nome1, bot: bot1 }, { nome: nome2, bot: bot2 }], semente);

for (let i = 1; i < estados.length; i++) {
  const antes = estados[i - 1]!;
  const agora = estados[i]!;
  for (const j of [0, 1] as const) {
    const a = antes.lutadores[j];
    const b = agora.lutadores[j];
    if (b.vida < a.vida) console.log(`f${agora.frame}  ${log.codigos[j]} levou ${a.vida - b.vida} (vida ${b.vida})`);
    else if (a.fase !== "blockstun" && b.fase === "blockstun") console.log(`f${agora.frame}  ${log.codigos[j]} defendeu`);
  }
}

const final = estados.at(-1)!;
const vencedor = final.vencedor === "empate" ? "empate" : log.codigos[final.vencedor as 0 | 1];
console.log(`\nVencedor: ${vencedor} em ${final.frame} frames (${(final.frame / FPS).toFixed(1)} s)`);
console.log(`Vida: ${log.codigos[0]} ${final.lutadores[0].vida} × ${log.codigos[1]} ${final.lutadores[1].vida}`);
console.log(`Log: ${log.decisoes.length} decisões, motor ${log.versaoMotor}, semente ${log.semente}`);

const reproduzido = simular(log);
const igual = (x: Estado[], y: Estado[]) => x.length === y.length && JSON.stringify(x) === JSON.stringify(y);
console.log(`simular(log) reproduz a luta: ${igual(estados, reproduzido) ? "sim" : "NÃO"}`);
