import { describe, expect, it } from "vitest";
import type { Log } from "../motor/tipos";
import { campeao, MAXIMO_DE_ROUNDS, novoDuelo, placar, registrar, sementeDoRound } from "./duelo";

const log = {} as Log;
const rel = { erroDeCarga: null, turnosPerdidos: 0, erros: [], saidas: [] };
const round = (vencedor: 0 | 1 | "empate") => ({ log, vencedor, relatorios: [rel, rel] as [typeof rel, typeof rel] });

describe("duelo melhor de 3", () => {
  it("quem faz 2 vence", () => {
    let d = novoDuelo(1);
    d = registrar(d, round(0));
    d = registrar(d, round(1));
    expect(campeao(d)).toBeNull();
    d = registrar(d, round(1));
    expect(placar(d)).toEqual([1, 2]);
    expect(campeao(d)).toBe(1);
    expect(() => registrar(d, round(0))).toThrow();
  });

  it("empate não conta ponto, mas tem teto", () => {
    let d = novoDuelo(1);
    for (let i = 0; i < MAXIMO_DE_ROUNDS; i++) d = registrar(d, round("empate"));
    expect(campeao(d)).toBe("empate");
  });

  it("semente de cada round é fixa e diferente", () => {
    expect(sementeDoRound(7, 1)).toBe(sementeDoRound(7, 1));
    expect(sementeDoRound(7, 1)).not.toBe(sementeDoRound(7, 2));
  });
});
