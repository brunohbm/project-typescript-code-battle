// Render: desenha um frame. Lê os estados, nunca os muda, nunca chama rng() nem Math.random().
// O "acaso" dos efeitos vem de um hash do frame: o mesmo frame sempre desenha igual.
//
// Game feel: partículas mostram ONDE, tremor mostra QUANTO e hit stop mostra QUANDO
// (o hit stop já vem da simulação: o estado fica parado e a tela congela junto).

import { Application, Container, Graphics, Text } from "pixi.js";
import { FPS, VIDA_INICIAL } from "../motor/regras";
import type { Estado, Lutador } from "../motor/tipos";
import { eventosRecentes, type Evento } from "./eventos";

export const LARGURA = 960;
export const ALTURA = 540;
const CHAO = 430;
const POSICAO_X = [400, 560] as const;
const CORES = [0x4cc9f0, 0xf72585] as const;
const DURACAO_PARTICULAS = 26;
const DURACAO_TREMOR = 14;
const DURACAO_FLASH = 4;

/** Hash inteiro → [0, 1). Determinístico e sem estado. */
function ruido(...n: number[]): number {
  let h = 0x811c9dc5;
  for (const x of n) {
    h = Math.imul(h ^ (x | 0), 0x01000193) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
  }
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export class Cena {
  private mundo = new Container();
  private fundo = new Graphics();
  private corpos = new Graphics();
  private efeitos = new Graphics();
  private hud = new Graphics();
  private textos: { nomes: Text[]; acoes: Text[]; tempo: Text; centro: Text };

  constructor(app: Application) {
    const estilo = (size: number, fill = 0xe0e0f0) => ({
      fontFamily: "ui-monospace, Menlo, Consolas, monospace",
      fontSize: size,
      fill,
    });
    this.mundo.addChild(this.fundo, this.corpos, this.efeitos);
    app.stage.addChild(this.mundo, this.hud);

    const nomes = [0, 1].map((i) => new Text({ text: "", style: estilo(16, CORES[i]) }));
    const acoes = [0, 1].map(() => new Text({ text: "", style: estilo(13, 0xa0a0c0) }));
    const tempo = new Text({ text: "", style: estilo(18) });
    const centro = new Text({ text: "", style: { ...estilo(44), fontWeight: "bold" } });
    nomes[1]!.anchor.set(1, 0);
    acoes.forEach((t) => t.anchor.set(0.5, 0));
    tempo.anchor.set(0.5, 0);
    centro.anchor.set(0.5);
    centro.position.set(LARGURA / 2, ALTURA / 2 - 60);
    this.hud.addChild(...nomes, ...acoes, tempo, centro);
    this.textos = { nomes, acoes, tempo, centro };
    this.desenharFundo();
  }

  desenhar(estados: Estado[], eventos: Evento[], frame: number, nomes: [string, string]): void {
    const estado = estados[frame];
    if (!estado) return;

    this.desenharTremor(eventos, frame);
    this.corpos.clear();
    estado.lutadores.forEach((l, i) => this.desenharLutador(l, i as 0 | 1, eventos, frame));
    this.desenharEfeitos(eventos, frame);
    this.desenharHud(estado, nomes, estados.length - 1 === frame);
  }

  private desenharFundo(): void {
    const g = this.fundo;
    g.rect(-40, -40, LARGURA + 80, ALTURA + 80).fill(0x1e1e2e);
    g.rect(-40, CHAO, LARGURA + 80, ALTURA - CHAO + 40).fill(0x2a2a3d);
    for (let x = -40; x < LARGURA + 40; x += 48) g.rect(x, CHAO, 2, ALTURA - CHAO).fill(0x33334a);
    g.rect(-40, CHAO, LARGURA + 80, 3).fill(0x45456a);
  }

  /** Tremor da tela: quanto. Soma dos acertos recentes, decaindo. */
  private desenharTremor(eventos: Evento[], frame: number): void {
    let amp = 0;
    for (const e of eventosRecentes(eventos, frame, DURACAO_TREMOR)) {
      const forca = e.tipo === "acerto" ? e.dano * 0.9 : 3;
      amp += forca * (1 - (frame - e.frame) / DURACAO_TREMOR);
    }
    this.mundo.position.set((ruido(frame, 1) - 0.5) * 2 * amp, (ruido(frame, 2) - 0.5) * 2 * amp);
  }

  private desenharLutador(l: Lutador, i: 0 | 1, eventos: Evento[], frame: number): void {
    const g = this.corpos;
    const lado = i === 0 ? 1 : -1; // 1 = olha para a direita
    const recente = eventosRecentes(eventos, frame, DURACAO_FLASH).find((e) => e.alvo === i);
    const recuo = l.fase === "hitstun" ? 14 : l.fase === "blockstun" ? 6 : 0;
    const x = POSICAO_X[i] - lado * recuo;
    const inclinacao = l.fase === "hitstun" ? -lado * 10 : l.fase === "startup" ? -lado * 4 : 0;

    // Mantém a cor do dev (para não parecer o outro lutador); o flash branco marca o acerto.
    const cor: number = recente?.tipo === "acerto" ? 0xffffff : CORES[i];
    const alpha = l.fase === "recovery" || l.fase === "hitstun" ? 0.65 : 1;

    // Sombra, pernas, tronco, cabeça.
    g.ellipse(x, CHAO + 4, 40, 8).fill({ color: 0x000000, alpha: 0.35 });
    g.rect(x - 18, CHAO - 60, 12, 60).fill({ color: cor, alpha });
    g.rect(x + 6, CHAO - 60, 12, 60).fill({ color: cor, alpha });
    g.roundRect(x - 26 + inclinacao, CHAO - 150, 52, 94, 10).fill({ color: cor, alpha });
    g.circle(x + inclinacao, CHAO - 172, 20).fill({ color: cor, alpha });

    // Braço: a pose mostra a ação e a fase.
    const ombro = { x: x + inclinacao + lado * 18, y: CHAO - 130 };
    const braco = (comprimento: number, angulo: number, espessura = 12, c = cor) => {
      const fx = ombro.x + lado * Math.cos(angulo) * comprimento;
      const fy = ombro.y + Math.sin(angulo) * comprimento;
      g.moveTo(ombro.x, ombro.y).lineTo(fx, fy).stroke({ width: espessura, color: c, alpha, cap: "round" });
      return { x: fx, y: fy };
    };

    switch (l.acao) {
      case "ataque":
        if (l.fase === "startup") braco(30, Math.PI * 0.85);
        else if (l.fase === "ativo") {
          const mao = braco(95, 0, 14);
          g.circle(mao.x, mao.y, 11).fill(0xffd166);
        } else braco(55, 0.4);
        break;
      case "agarrao":
        if (l.fase === "startup") {
          braco(40, -0.3);
          braco(40, 0.5);
        } else if (l.fase === "ativo") {
          const a = braco(90, -0.15);
          const b = braco(90, 0.25);
          g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 6, color: 0x06d6a0 });
        } else braco(45, 1.1);
        break;
      case "defesa": {
        const subir = l.fase === "startup" ? 0.5 : l.fase === "ativo" ? 1 : 0.4;
        braco(34, -0.9 * subir);
        break;
      }
      default:
        braco(36, 0.7);
    }

    // Escudo da defesa (ativo) e brilho do bloqueio.
    if ((l.acao === "defesa" && l.fase === "ativo") || l.fase === "blockstun") {
      const cx = x + lado * 20;
      const inicio = lado > 0 ? -Math.PI / 2.4 : Math.PI - Math.PI / 2.4;
      g.arc(cx, CHAO - 110, 78, inicio, inicio + (Math.PI / 2.4) * 2).stroke({
        width: l.fase === "blockstun" ? 9 : 5,
        color: l.fase === "blockstun" ? 0x9be7ff : 0x6c8cff,
        alpha: l.fase === "blockstun" ? 1 : 0.7,
      });
    }
  }

  /** Partículas: onde. Saem do ponto de contato, com direções vindas do hash do evento. */
  private desenharEfeitos(eventos: Evento[], frame: number): void {
    const g = this.efeitos;
    g.clear();
    for (const e of eventosRecentes(eventos, frame, DURACAO_PARTICULAS)) {
      const t = frame - e.frame;
      const ladoDoAlvo = e.alvo === 0 ? 1 : -1;
      const ox = POSICAO_X[e.alvo] + ladoDoAlvo * 30;
      const oy = CHAO - 125;
      const n = e.tipo === "acerto" ? 10 + e.dano : 10;
      const cor = e.tipo === "acerto" ? 0xffb703 : 0x9be7ff;
      const vida = 1 - t / DURACAO_PARTICULAS;
      for (let k = 0; k < n; k++) {
        const ang = (ruido(e.frame, e.alvo, k, 1) - 0.5) * Math.PI * 1.4;
        const vel = 3 + ruido(e.frame, e.alvo, k, 2) * (e.tipo === "acerto" ? 7 : 4);
        const px = ox - ladoDoAlvo * Math.cos(ang) * vel * t;
        const py = Math.min(CHAO, oy + Math.sin(ang) * vel * t + 0.18 * t * t);
        g.circle(px, py, 2 + 3 * vida).fill({ color: cor, alpha: vida });
      }
      if (t < 3) g.circle(ox, oy, 30 - t * 6).fill({ color: 0xffffff, alpha: 0.8 - t * 0.25 });
    }
  }

  private desenharHud(e: Estado, nomes: [string, string], ultimo: boolean): void {
    const g = this.hud;
    g.clear();
    const largura = 400;
    e.lutadores.forEach((l, i) => {
      const x = i === 0 ? 30 : LARGURA - 30 - largura;
      const frac = Math.max(0, l.vida) / VIDA_INICIAL;
      g.rect(x, 26, largura, 18).fill(0x111122);
      const w = largura * frac;
      g.rect(i === 0 ? x + largura - w : x, 26, w, 18).fill(frac > 0.3 ? CORES[i] : 0xff4d6d);
      g.rect(x, 26, largura, 18).stroke({ width: 2, color: 0x45456a });

      const nome = this.textos.nomes[i]!;
      nome.text = `${nomes[i]}  ${Math.max(0, l.vida)}`;
      nome.position.set(i === 0 ? 30 : LARGURA - 30, 50);

      const acao = this.textos.acoes[i]!;
      acao.text = l.fase === "livre" ? "livre" : `${l.acao ? `${l.acao} · ` : ""}${l.fase} ${l.restante}`;
      acao.position.set(POSICAO_X[i], CHAO + 22);
    });

    const t = this.textos.tempo;
    t.text = `frame ${e.frame}  ·  ${(e.frame / FPS).toFixed(2)} s${e.hitstop > 0 ? "  ·  hit stop" : ""}`;
    t.position.set(LARGURA / 2, 52);

    const c = this.textos.centro;
    if (ultimo && e.vencedor !== null) {
      c.text = e.vencedor === "empate" ? "EMPATE" : `${nomes[e.vencedor]} VENCE`;
      c.style.fill = e.vencedor === "empate" ? 0xffffff : CORES[e.vencedor];
    } else c.text = "";
  }
}
