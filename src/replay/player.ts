// O player só escolhe QUAL frame mostrar. Ele não simula nada: os estados já existem.
// Usa um acumulador: o tempo real entra, e sai um número inteiro de frames.

import { FPS } from "../motor/regras";

const MS_POR_FRAME = 1000 / FPS;

export class Player {
  frame = 0;
  tocando = false;
  velocidade = 1;
  private acumulado = 0;

  constructor(public totalDeFrames: number) {}

  /** Chamado a cada quadro da tela com o tempo real que passou. */
  avancar(dtMs: number): void {
    if (!this.tocando) return;
    this.acumulado += dtMs * this.velocidade;
    while (this.acumulado >= MS_POR_FRAME) {
      this.acumulado -= MS_POR_FRAME;
      if (this.frame >= this.ultimo) {
        this.tocando = false;
        this.acumulado = 0;
        return;
      }
      this.frame += 1;
    }
  }

  tocar(): void {
    if (this.frame >= this.ultimo) this.frame = 0;
    this.tocando = true;
  }

  pausar(): void {
    this.tocando = false;
    this.acumulado = 0;
  }

  irPara(frame: number): void {
    this.frame = Math.max(0, Math.min(this.ultimo, Math.round(frame)));
    this.acumulado = 0;
  }

  passo(delta: number): void {
    this.pausar();
    this.irPara(this.frame + delta);
  }

  get ultimo(): number {
    return Math.max(0, this.totalDeFrames - 1);
  }
}
