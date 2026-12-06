// Gerador com semente (mulberry32). Mesma semente, mesma sequência, em qualquer máquina:
// só usa operações inteiras de 32 bits.

export function criarRng(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Semente de cada dev, derivada da semente da luta. Um bot não mexe no acaso do outro. */
export function sementeDoLutador(sementeDaLuta: number, lutador: 0 | 1): number {
  let h = (sementeDaLuta ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (lutador + 1), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
