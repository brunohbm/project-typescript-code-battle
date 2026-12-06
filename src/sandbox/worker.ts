// Web Worker: roda a luta inteira fora da thread da página.
// Se um bot travar o QuickJS de um jeito que o limite não pegue, só o worker trava.

import variant from "@jitl/quickjs-singlefile-browser-release-sync";
import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core";
import { lutarComCodigo } from "./sandbox";

export interface PedidoDeLuta {
  codigos: [string, string];
  semente: number;
}

const quickJS = newQuickJSWASMModuleFromVariant(variant);

self.onmessage = async (ev: MessageEvent<PedidoDeLuta>) => {
  try {
    const resultado = lutarComCodigo(await quickJS, ev.data.codigos, ev.data.semente);
    self.postMessage({ ok: true, resultado });
  } catch (e) {
    self.postMessage({ ok: false, erro: e instanceof Error ? e.message : String(e) });
  }
};
