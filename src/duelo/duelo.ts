// Duelo em melhor de 3. Entre os rounds, cada dev vê o replay e ajusta o código.

import type { Log, Vencedor } from "../motor/tipos";
import type { Relatorio } from "../sandbox/sandbox";

export const VITORIAS_PARA_VENCER = 2;
/** Empate não conta ponto. Este teto evita um duelo sem fim de empates. */
export const MAXIMO_DE_ROUNDS = 7;

export interface Round {
  numero: number;
  log: Log;
  vencedor: Vencedor;
  relatorios: [Relatorio, Relatorio];
}

export interface Duelo {
  sementeDaPartida: number;
  rounds: Round[];
}

export function novoDuelo(sementeDaPartida: number): Duelo {
  return { sementeDaPartida: sementeDaPartida >>> 0, rounds: [] };
}

/** Cada round tem a própria semente, derivada da partida: o duelo inteiro é reproduzível. */
export function sementeDoRound(sementeDaPartida: number, numero: number): number {
  let h = Math.imul((sementeDaPartida ^ 0x27d4eb2d) >>> 0, 0x165667b1) >>> 0;
  h = Math.imul(h ^ numero, 0x9e3779b1) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
}

export function placar(d: Duelo): [number, number] {
  const p: [number, number] = [0, 0];
  for (const r of d.rounds) if (r.vencedor === 0 || r.vencedor === 1) p[r.vencedor] += 1;
  return p;
}

/** Quem venceu o duelo; "empate" se bateu o teto de rounds igualado; null se ainda não acabou. */
export function campeao(d: Duelo): Vencedor {
  const [a, b] = placar(d);
  if (a >= VITORIAS_PARA_VENCER) return 0;
  if (b >= VITORIAS_PARA_VENCER) return 1;
  if (d.rounds.length >= MAXIMO_DE_ROUNDS) return a === b ? "empate" : a > b ? 0 : 1;
  return null;
}

export function proximoNumero(d: Duelo): number {
  return d.rounds.length + 1;
}

export function registrar(d: Duelo, round: Omit<Round, "numero">): Duelo {
  if (campeao(d) !== null) throw new Error("O duelo já acabou");
  return { ...d, rounds: [...d.rounds, { ...round, numero: proximoNumero(d) }] };
}
