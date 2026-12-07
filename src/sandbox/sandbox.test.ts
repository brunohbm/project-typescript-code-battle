import variant from "@jitl/quickjs-singlefile-mjs-release-sync";
import { newQuickJSWASMModuleFromVariant, type QuickJSWASMModule } from "quickjs-emscripten-core";
import { beforeAll, describe, expect, it } from "vitest";
import { simular } from "../motor/simular";
import { EXEMPLOS } from "../docs/exemplos";
import { lutarComCodigo } from "./sandbox";

let QuickJS: QuickJSWASMModule;
beforeAll(async () => {
  QuickJS = await newQuickJSWASMModuleFromVariant(variant);
});

const PUNIDOR = `
function decidir(v) {
  if (v.oponente.fase === "recovery" && v.oponente.restante >= v.golpes.ataque.startup) return "ataque";
  return "defesa";
}`;
const ALEATORIO = `
function decidir() {
  const r = Math.random();
  return r < 0.4 ? "ataque" : r < 0.7 ? "agarrao" : r < 0.9 ? "defesa" : "esperar";
}`;
const AGRESSIVO = `function decidir() { return "ataque"; }`;

const decisoesDe = (log: { decisoes: { lutador: number; decisao: string }[] }, i: number) =>
  log.decisoes.filter((d) => d.lutador === i).map((d) => d.decisao);

describe("sandbox", () => {
  it("roda o código do dev e o log reproduz a luta", () => {
    const { log, relatorios } = lutarComCodigo(QuickJS, [AGRESSIVO, PUNIDOR], 1);
    expect(relatorios[0].erroDeCarga).toBeNull();
    expect(decisoesDe(log, 0).every((d) => d === "ataque")).toBe(true);
    expect(simular(log).at(-1)!.vencedor).toBe(1);
  });

  it("mesma semente, mesma luta (Math.random vira o rng do dev)", () => {
    const x = lutarComCodigo(QuickJS, [ALEATORIO, ALEATORIO], 42);
    const y = lutarComCodigo(QuickJS, [ALEATORIO, ALEATORIO], 42);
    const z = lutarComCodigo(QuickJS, [ALEATORIO, ALEATORIO], 43);
    expect(y.log).toEqual(x.log);
    expect(z.log.decisoes).not.toEqual(x.log.decisoes);
  });

  it("Date.now() devolve o frame da luta", () => {
    const bot = `function decidir(v) { if (Date.now() !== v.frame) throw new Error("relógio"); return "defesa"; }`;
    const { relatorios } = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    expect(relatorios[0].erros).toEqual([]);
  });

  it("não enxerga nada do host", () => {
    const bot = `
      const visiveis = ["process", "fetch", "require", "window", "self", "__rng", "__frame", "__log", "WeakRef"]
        .filter((n) => typeof globalThis[n] !== "undefined");
      function decidir() { if (visiveis.length) throw new Error(visiveis.join(",")); return "defesa"; }`;
    const { relatorios } = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    expect(relatorios[0].erros).toEqual([]);
  });

  it("não troca o rng: Math.random e rng são fixos", () => {
    const bot = `
      Math.random = () => 0.5; // tentativa ignorada (propriedade fixa)
      function decidir() { return Math.random() === 0.5 ? "ataque" : "defesa"; }`;
    const { log } = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    expect(decisoesDe(log, 0).every((d) => d === "defesa")).toBe(true);
  });

  it("laço infinito perde o turno, e a luta continua", () => {
    const bot = `function decidir() { while (true) {} }`;
    const { log, relatorios } = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    expect(decisoesDe(log, 0).every((d) => d === "esperar")).toBe(true);
    expect(relatorios[0].erros[0]).toMatch(/CPU/);
    expect(simular(log).at(-1)!.vencedor).toBe(1);
  });

  it("laço infinito na carga do código", () => {
    const { relatorios } = lutarComCodigo(QuickJS, [`while (true) {}`, AGRESSIVO], 1);
    expect(relatorios[0].erroDeCarga).toMatch(/CPU/);
  });

  it("estourar a memória perde só aquele turno, e a VM continua", () => {
    // Estoura a memória no primeiro turno; o lixo é local e é coletado depois.
    const bot = `
      let primeiro = true;
      function decidir() {
        if (primeiro) {
          primeiro = false;
          const lixo = [];
          for (;;) lixo.push(new Array(100000).fill(1));
        }
        return "defesa";
      }`;
    const { log, relatorios } = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    const decisoes = decisoesDe(log, 0);
    expect(decisoes[0]).toBe("esperar");
    expect(decisoes.slice(1).every((d) => d === "defesa")).toBe(true);
    expect(relatorios[0].turnosPerdidos).toBe(1);
  });

  it("um turno caro mas dentro do limite passa, e o resultado é sempre o mesmo", () => {
    // Trabalho perto do limite: se o limite dependesse do relógio, isso oscilaria.
    // Só nos primeiros turnos, para o teste não ficar lento.
    const bot = `let n = 0; function decidir(v) { if (n++ > 20) return "defesa"; let s = 0; for (let i = 0; i < 200000; i++) s += i % 7; return s > 0 ? "defesa" : "ataque"; }`;
    const x = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    const y = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    expect(x.relatorios[0].erros).toEqual([]);
    expect(y.log).toEqual(x.log);
  });

  it("erro de sintaxe vira erro de carga, sem derrubar a luta", () => {
    const { relatorios, log } = lutarComCodigo(QuickJS, [`function decidir( {`, AGRESSIVO], 1);
    expect(relatorios[0].erroDeCarga).toMatch(/SyntaxError/);
    expect(simular(log).at(-1)!.vencedor).toBe(1);
  });

  it("console.log aparece no relatório com o frame", () => {
    const bot = `function decidir(v) { console.log("oi", v.eu.vida); return "defesa"; }`;
    const { relatorios } = lutarComCodigo(QuickJS, [bot, AGRESSIVO], 1);
    expect(relatorios[0].saidas[0]).toBe("f0: oi 100");
  });
});

describe("exemplos da aba de documentação", () => {
  it.each(EXEMPLOS.map((e) => [e.nome, e.codigo]))("%s roda sem erro", (_nome, codigo) => {
    const { relatorios } = lutarComCodigo(QuickJS, [codigo, ALEATORIO], 3);
    expect(relatorios[0].erroDeCarga).toBeNull();
    expect(relatorios[0].erros).toEqual([]);
  });
});
