// Lado da página: manda a luta para o worker e espera o log.

import type { ResultadoDaLuta } from "./sandbox";
import type { PedidoDeLuta } from "./worker";

/**
 * Rede de segurança do host, não regra do jogo. O limite que decide turnos é por instruções,
 * dentro da sandbox. Se isto disparar, a luta não tem resultado (não vira um resultado diferente).
 */
const TEMPO_MAXIMO_MS = 30_000;

export function rodarLuta(codigos: [string, string], semente: number): Promise<ResultadoDaLuta> {
  const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error("A luta passou do tempo máximo do navegador e foi cancelada."));
    }, TEMPO_MAXIMO_MS);
    worker.onmessage = (ev: MessageEvent<{ ok: true; resultado: ResultadoDaLuta } | { ok: false; erro: string }>) => {
      clearTimeout(timer);
      worker.terminate();
      if (ev.data.ok) resolve(ev.data.resultado);
      else reject(new Error(ev.data.erro));
    };
    worker.onerror = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      reject(new Error(ev.message || "Erro no worker"));
    };
    const pedido: PedidoDeLuta = { codigos, semente };
    worker.postMessage(pedido);
  });
}
