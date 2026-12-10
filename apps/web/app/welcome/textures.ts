import * as THREE from "three";

// Surface textures for the landing-page house, painted onto canvases at runtime so the
// page ships no image assets. Each is seeded, so the house looks the same on every visit.

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const tmp = new THREE.Color();
function shade(hex: string, dl: number, ds = 0) {
  return tmp.set(hex).offsetHSL(0, ds, dl).getStyle();
}

function make(
  size: [number, number],
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = size[0];
  c.height = size[1];
  draw(c.getContext("2d")!, size[0], size[1]);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function speckle(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: string,
  n: number,
  spread: number,
  seed: number,
) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = shade(base, (r() - 0.5) * spread);
    g.globalAlpha = 0.35 + r() * 0.4;
    const s = 1 + r() * 2.5;
    g.fillRect(r() * w, r() * h, s, s);
  }
  g.globalAlpha = 1;
}

/** Oak floorboards: staggered planks, each a slightly different tone, with grain. */
export function planks(base = "#c99a6b", seed = 3) {
  return make([512, 512], (g, w, h) => {
    const r = rng(seed);
    const rows = 8;
    const rh = h / rows;
    for (let row = 0; row < rows; row++) {
      let x = -r() * w * 0.5;
      while (x < w) {
        const len = w * (0.35 + r() * 0.4);
        const tone = shade(base, (r() - 0.5) * 0.09, (r() - 0.5) * 0.06);
        g.fillStyle = tone;
        g.fillRect(x, row * rh, len, rh);
        // grain
        g.strokeStyle = shade(base, -0.08 - r() * 0.05);
        g.globalAlpha = 0.25;
        g.lineWidth = 1;
        for (let k = 0; k < 6; k++) {
          const y = row * rh + 4 + r() * (rh - 8);
          g.beginPath();
          g.moveTo(x, y);
          g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 6, x + len * 0.6, y + (r() - 0.5) * 6, x + len, y);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.fillStyle = shade(base, -0.22);
        g.fillRect(x, row * rh, 1.5, rh);
        x += len;
      }
      g.fillStyle = shade(base, -0.24);
      g.fillRect(0, row * rh, w, 1.5);
    }
  });
}

/** Terracotta roof tiles in staggered courses, each darker at its lower lip. */
export function tiles(base = "#a65a42", seed = 11) {
  return make([512, 512], (g, w, h) => {
    const r = rng(seed);
    const cols = 10;
    const rows = 8;
    const tw = w / cols;
    const th = h / rows;
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? tw / 2 : 0;
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + off;
        const y = row * th;
        const grad = g.createLinearGradient(0, y, 0, y + th);
        const tone = (r() - 0.5) * 0.08;
        grad.addColorStop(0, shade(base, tone + 0.05));
        grad.addColorStop(0.75, shade(base, tone));
        grad.addColorStop(1, shade(base, tone - 0.16));
        g.fillStyle = grad;
        g.beginPath();
        g.roundRect(x + 1, y, tw - 2, th - 1, [0, 0, 6, 6]);
        g.fill();
      }
    }
  });
}

/** Running-bond brick with pale mortar. */
export function bricks(base = "#8e4a36", seed = 5) {
  return make([256, 256], (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = "#d9d0c1";
    g.fillRect(0, 0, w, h);
    const rows = 16;
    const bh = h / rows;
    const bw = w / 6;
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col <= 6; col++) {
        g.fillStyle = shade(base, (r() - 0.5) * 0.12, (r() - 0.5) * 0.1);
        g.fillRect(col * bw + off + 1.5, row * bh + 1.5, bw - 3, bh - 3);
      }
    }
  });
}

/** Dutch klinkers for the drive: small fired pavers, red and grey, in stretcher bond. */
export function klinkers(seed = 7) {
  return make([256, 256], (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = "#9d948a";
    g.fillRect(0, 0, w, h);
    const rows = 16;
    const bh = h / rows;
    const bw = w / 8;
    for (let row = 0; row < rows; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col <= 8; col++) {
        g.fillStyle = shade(r() > 0.35 ? "#8f5a48" : "#6f655d", (r() - 0.5) * 0.12);
        g.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
      }
    }
  });
}

/** Lawn: a green base with thousands of short blades in mixed tones. */
export function grass(base = "#9fb886", seed = 13) {
  return make([512, 512], (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = r() * w;
      const y = r() * h;
      g.strokeStyle = shade(base, (r() - 0.45) * 0.16, (r() - 0.5) * 0.1);
      g.globalAlpha = 0.5;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

/** Fine speckle for plaster, concrete and the ground beyond the garden. */
export function grain(base: string, seed = 17, spread = 0.06, n = 5000) {
  return make([256, 256], (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, base, n, spread, seed);
  });
}

/** Vertical shiplap boards for the shed. */
export function boards(base = "#7a5a40", seed = 19) {
  return make([256, 256], (g, w, h) => {
    const r = rng(seed);
    const n = 8;
    const bw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = shade(base, (r() - 0.5) * 0.08);
      g.fillRect(i * bw, 0, bw, h);
      g.fillStyle = shade(base, -0.18);
      g.fillRect(i * bw, 0, 2, h);
    }
  });
}
