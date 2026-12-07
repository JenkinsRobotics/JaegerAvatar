// A stream frame (RGB bytes) as canvas pixels (RGBA), with the engine's green made see-through when asked: how an
// output window is transparent. The stream carries no transparency of its own (the engine's channel drops it).
// ponytail: a colour-distance key. A part of her within FAR of the green goes thin, and an antialiased edge can keep
// a faint green line. The real answer is the engine sending its alpha; then this file goes.
export const GREEN = [0, 177, 64];   // #00b140: what the engine's renderer page fills behind her for ?bg=green (web/host/loop.js)
const NEAR = 40, FAR = 100;          // distance from the green: nearer is background, farther is her, between is an edge

export function toRgba(rgb: Uint8Array, out: Uint8ClampedArray, key: boolean) {
  for (let i = 0, o = 0; i < rgb.length; i += 3, o += 4) {
    let g = rgb[i + 1], alpha = 255;
    const r = rgb[i], b = rgb[i + 2];
    if (key) {
      const far = (r - GREEN[0]) ** 2 + (g - GREEN[1]) ** 2 + (b - GREEN[2]) ** 2;
      if (far < FAR * FAR) {
        alpha = far <= NEAR * NEAR ? 0 : Math.round((Math.sqrt(far) - NEAR) / (FAR - NEAR) * 255);
        g = Math.min(g, Math.max(r, b));   // an edge is her colour mixed with the green: take the green back out
      }
    }
    out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = alpha;
  }
}
