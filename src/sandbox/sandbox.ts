// Roda o código de um dev dentro do QuickJS (WASM), isolado da página.
// Este arquivo não depende do navegador: o worker e os testes passam o módulo QuickJS.

import type { QuickJSWASMModule } from "quickjs-emscripten-core";
import {
  LIMITE_DE_MEMORIA,
  LIMITE_DE_PILHA,
  LIMITE_DE_TICKS_NA_CARGA,
  LIMITE_DE_TICKS_POR_TURNO,
} from "../motor/regras";
import { lutar } from "../motor/simular";
import type { Bot, Decisao, Log } from "../motor/tipos";

/** O que aconteceu com um bot durante a luta. Não afeta o resultado: é só para o dev ler. */
export interface Relatorio {
  erroDeCarga: string | null;
  /** Turnos perdidos por erro, estouro de CPU ou de memória. */
  turnosPerdidos: number;
  /** As primeiras mensagens de erro, para o dev depurar. */
  erros: string[];
  /** Saída de console.log (limitada). */
  saidas: string[];
}

const MAX_MENSAGENS = 50;

// Roda antes do código do dev. Troca o que não é determinístico e esconde as funções do host.
const PRELUDIO = `
(() => {
  const hostRng = __rng, hostFrame = __frame, hostLog = __log;
  delete globalThis.__rng; delete globalThis.__frame; delete globalThis.__log;
  const fixo = (alvo, nome, valor) =>
    Object.defineProperty(alvo, nome, { value: valor, writable: false, configurable: false, enumerable: false });

  // Acaso só pelo rng() com semente do próprio dev.
  fixo(globalThis, "rng", () => hostRng());
  fixo(Math, "random", () => hostRng());
  // O relógio é o frame da luta.
  fixo(globalThis, "Date", Object.freeze({ now: () => hostFrame() }));
  // Dependem do momento do GC: fora.
  delete globalThis.WeakRef;
  delete globalThis.FinalizationRegistry;

  fixo(globalThis, "console", Object.freeze({ log: (...partes) => hostLog(partes.map(String).join(" ")) }));
})();
`;

export interface BotSandbox {
  bot: Bot;
  relatorio(): Relatorio;
  liberar(): void;
}

export function criarBotSandbox(QuickJS: QuickJSWASMModule, codigo: string): BotSandbox {
  const runtime = QuickJS.newRuntime();
  runtime.setMemoryLimit(LIMITE_DE_MEMORIA);
  runtime.setMaxStackSize(LIMITE_DE_PILHA);

  let ticks = 0;
  let limite = LIMITE_DE_TICKS_NA_CARGA;
  runtime.setInterruptHandler(() => ++ticks > limite);

  const vm = runtime.newContext();
  const relatorio: Relatorio = { erroDeCarga: null, turnosPerdidos: 0, erros: [], saidas: [] };
  let rngAtual: () => number = () => 0;
  let frameAtual = 0;

  const anotar = (lista: string[], msg: string) => {
    if (lista.length < MAX_MENSAGENS) lista.push(msg);
  };

  for (const [nome, fn] of [
    ["__rng", () => vm.newNumber(rngAtual())],
    ["__frame", () => vm.newNumber(frameAtual)],
    [
      "__log",
      (texto: unknown) => {
        anotar(relatorio.saidas, `f${frameAtual}: ${vm.getString(texto as Parameters<typeof vm.getString>[0])}`);
      },
    ],
  ] as const) {
    const h = vm.newFunction(nome, fn as never);
    vm.setProp(vm.global, nome, h);
    h.dispose();
  }

  /** Roda um trecho com o orçamento dado. Devolve o valor ou a mensagem de erro. */
  const rodar = (codigoJs: string, orcamento: number): { ok: true; valor: unknown } | { ok: false; erro: string } => {
    ticks = 0;
    limite = orcamento;
    const r = vm.evalCode(codigoJs, "bot.js");
    if (r.error) {
      const e = vm.dump(r.error) as { name?: string; message?: string } | string;
      r.error.dispose();
      const msg = typeof e === "string" ? e : `${e?.name ?? "Erro"}: ${e?.message ?? ""}`;
      return { ok: false, erro: ticks > orcamento ? `Limite de CPU estourado (${msg})` : msg };
    }
    const valor = vm.dump(r.value);
    r.value.dispose();
    return { ok: true, valor };
  };

  const preludio = rodar(PRELUDIO, Number.MAX_SAFE_INTEGER);
  if (!preludio.ok) throw new Error(`Prelúdio da sandbox falhou: ${preludio.erro}`);

  const carga = rodar(codigo, LIMITE_DE_TICKS_NA_CARGA);
  if (!carga.ok) relatorio.erroDeCarga = carga.erro;

  const bot: Bot = (visao, rng) => {
    rngAtual = rng;
    frameAtual = visao.frame;
    if (relatorio.erroDeCarga) {
      relatorio.turnosPerdidos += 1;
      return "esperar";
    }
    const r = rodar(`decidir(${JSON.stringify(visao)})`, LIMITE_DE_TICKS_POR_TURNO);
    if (!r.ok) {
      relatorio.turnosPerdidos += 1;
      anotar(relatorio.erros, `f${visao.frame}: ${r.erro}`);
      return "esperar";
    }
    return r.valor as Decisao; // lutar() valida: valor inválido vira "esperar"
  };

  return {
    bot,
    relatorio: () => structuredClone(relatorio),
    liberar: () => {
      vm.dispose();
      runtime.dispose();
    },
  };
}

export interface ResultadoDaLuta {
  log: Log;
  relatorios: [Relatorio, Relatorio];
}

/** Luta entre dois códigos. Cada dev tem o próprio runtime: memória e CPU separadas. */
export function lutarComCodigo(QuickJS: QuickJSWASMModule, codigos: [string, string], semente: number): ResultadoDaLuta {
  const a = criarBotSandbox(QuickJS, codigos[0]);
  const b = criarBotSandbox(QuickJS, codigos[1]);
  try {
    const { log } = lutar([{ nome: codigos[0], bot: a.bot }, { nome: codigos[1], bot: b.bot }], semente);
    return { log, relatorios: [a.relatorio(), b.relatorio()] };
  } finally {
    a.liberar();
    b.liberar();
  }
}
