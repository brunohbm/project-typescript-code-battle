import { Application } from "pixi.js";

// Tamanho lógico da arena. O render escala a partir daqui.
const LARGURA = 960;
const ALTURA = 540;

async function iniciar(): Promise<void> {
  const app = new Application();
  await app.init({ width: LARGURA, height: ALTURA, background: "#1e1e2e", antialias: true });

  const raiz = document.getElementById("app");
  if (!raiz) throw new Error("Elemento #app não encontrado");
  raiz.appendChild(app.canvas);
}

void iniciar();
