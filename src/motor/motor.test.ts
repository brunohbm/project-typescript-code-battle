import { describe, expect, it } from "vitest";
import { agressivo, aleatorio, punidor } from "../bots/exemplos";
import { dominantes, troca } from "./balanco";
import { estadoInicial, passo } from "./passo";
import { punivel, vantagemNoBloqueio } from "./regras";
import { lutar, simular } from "./simular";
import type { Bot } from "./tipos";

const BOTS: Record<string, Bot> = { agressivo, aleatorio, punidor };
const pares = Object.keys(BOTS).flatMap((a) => Object.keys(BOTS).map((b) => [a, b] as const));
const luta = (a: string, b: string, semente: number) =>
  lutar([{ nome: a, bot: BOTS[a]! }, { nome: b, bot: BOTS[b]! }], semente);

describe("determinismo", () => {
  it.each(pares)("%s × %s: mesma semente, mesma luta, frame a frame", (a, b) => {
    for (const semente of [1, 42, 123456789]) {
      const x = luta(a, b, semente);
      const y = luta(a, b, semente);
      expect(y.estados.length).toBe(x.estados.length);
      x.estados.forEach((estado, f) => expect(y.estados[f], `frame ${f}`).toEqual(estado));
      expect(y.log).toEqual(x.log);
    }
  });

  it.each(pares)("%s × %s: simular(log) reproduz os estados", (a, b) => {
    const { log, estados } = luta(a, b, 7);
    expect(simular(log)).toEqual(estados);
  });

  it("simular(log) passa por JSON sem perder nada", () => {
    const { log, estados } = luta("aleatorio", "aleatorio", 99);
    expect(simular(JSON.parse(JSON.stringify(log)))).toEqual(estados);
  });

  it("semente diferente muda a luta do bot aleatório", () => {
    expect(luta("aleatorio", "aleatorio", 1).log.decisoes).not.toEqual(luta("aleatorio", "aleatorio", 2).log.decisoes);
  });

  it("um bot não mexe no acaso do outro", () => {
    // O lutador 0 anota os números que tira. O oponente gasta o próprio rng ou não:
    // a sequência do lutador 0 tem que ser a mesma.
    const sequencia = (oponente: Bot) => {
      const vistos: number[] = [];
      const anotador: Bot = (_v, rng) => {
        vistos.push(rng());
        return "defesa";
      };
      lutar([{ nome: "a", bot: anotador }, { nome: "b", bot: oponente }], 5);
      return vistos.slice(0, 20);
    };
    const guloso: Bot = (_v, rng) => {
      for (let i = 0; i < 7; i++) rng();
      return "defesa";
    };
    expect(sequencia(guloso)).toEqual(sequencia(() => "defesa"));
  });

  it("log de outra versão do motor é recusado", () => {
    const { log } = luta("agressivo", "punidor", 1);
    expect(() => simular({ ...log, versaoMotor: "0.0.0" })).toThrow();
  });
});

describe("passo", () => {
  it("não muda o estado recebido", () => {
    const e = estadoInicial();
    const copia = structuredClone(e);
    passo(e, ["ataque", "defesa"]);
    expect(e).toEqual(copia);
  });

  it("troca: os dois acertam no mesmo frame", () => {
    const { estados } = luta("agressivo", "agressivo", 1);
    const primeiro = estados.find((e) => e.lutadores.some((l) => l.vida < 100))!;
    expect(primeiro.lutadores.map((l) => l.vida)).toEqual([90, 90]);
  });

  it("bot que quebra ou devolve lixo perde o turno", () => {
    const quebra: Bot = () => {
      throw new Error("bug");
    };
    const lixo = (() => "voar") as unknown as Bot;
    for (const ruim of [quebra, lixo]) {
      const { log } = lutar([{ nome: "ruim", bot: ruim }, { nome: "p", bot: punidor }], 1);
      expect(log.decisoes.filter((d) => d.lutador === 0).every((d) => d.decisao === "esperar")).toBe(true);
    }
  });
});

describe("triângulo", () => {
  it("ataque vence agarrão", () => expect(troca("ataque", "agarrao")).toBeGreaterThan(0));
  it("agarrão vence defesa", () => expect(troca("agarrao", "defesa")).toBeGreaterThan(0));
  it("defesa vence ataque (bloqueia e pune)", () => expect(troca("defesa", "ataque")).toBeGreaterThan(0));
  it("espelhos empatam", () => {
    for (const g of ["ataque", "agarrao", "defesa"] as const) expect(troca(g, g)).toBe(0);
  });
});

describe("golpe punível", () => {
  it("ataque bloqueado é punível pelo ataque", () => {
    expect(vantagemNoBloqueio("ataque")).toBe(-10);
    expect(punivel("ataque", 4)).toBe(true);
  });

  it("a borda pune: startup igual a −vantagem ainda acerta", () => {
    expect(punivel("ataque", 10)).toBe(true);
    expect(punivel("ataque", 11)).toBe(false);
  });

  it("o punidor acerta o agressivo ainda em recovery", () => {
    const { estados } = luta("agressivo", "punidor", 1);
    const i = estados.findIndex((e) => e.lutadores[0].vida < 100);
    expect(estados[i - 1]!.lutadores[0].fase).toBe("recovery");
  });
});

describe("balanceamento", () => {
  it("nenhum golpe é estratégia dominante", () => expect(dominantes()).toEqual([]));
});
