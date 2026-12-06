import { describe, expect, it } from "vitest";
import { agressivo, punidor } from "../bots/exemplos";
import { lutar } from "../motor/simular";
import { extrairEventos } from "./eventos";
import { Player } from "./player";

describe("player", () => {
  it("o acumulador transforma tempo real em frames inteiros", () => {
    const p = new Player(100);
    p.tocar();
    p.avancar(10); // menos de 1 frame (16,67 ms)
    expect(p.frame).toBe(0);
    p.avancar(10); // 20 ms acumulados: 1 frame, sobra 3,33
    expect(p.frame).toBe(1);
    p.avancar(1000); // +60 frames
    expect(p.frame).toBe(61);
  });

  it("câmera lenta: 0,25× anda 4 vezes menos", () => {
    const p = new Player(1000);
    p.velocidade = 0.25;
    p.tocar();
    p.avancar(1000);
    expect(p.frame).toBe(15);
  });

  it("para no último frame e não passa dele", () => {
    const p = new Player(10);
    p.tocar();
    p.avancar(10_000);
    expect(p.frame).toBe(9);
    expect(p.tocando).toBe(false);
  });

  it("pausado não anda; passo anda 1 frame e pausa", () => {
    const p = new Player(10);
    p.avancar(1000);
    expect(p.frame).toBe(0);
    p.passo(1);
    p.passo(-5);
    expect(p.frame).toBe(0);
  });
});

describe("eventos", () => {
  it("acha bloqueios e acertos do punidor contra o agressivo", () => {
    const { estados } = lutar([{ nome: "a", bot: agressivo }, { nome: "p", bot: punidor }], 1);
    const ev = extrairEventos(estados);
    expect(ev[0]).toMatchObject({ tipo: "bloqueio", alvo: 1 });
    expect(ev[1]).toMatchObject({ tipo: "acerto", alvo: 0, dano: 10 });
    expect(ev.filter((e) => e.tipo === "acerto")).toHaveLength(10);
  });
});
