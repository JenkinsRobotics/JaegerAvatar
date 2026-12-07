import { expect, test } from "vitest";
import { soundParser } from "./recordSound";

function frame(head: object, pcm: number[] = []) {
  const json = new TextEncoder().encode(JSON.stringify({ ...head, bytes: pcm.length })), out = new Uint8Array(4 + json.length + pcm.length);
  new DataView(out.buffer).setUint32(0, json.length); out.set(json, 4); out.set(pcm, 4 + json.length);
  return out;
}

test("sound frames are read whole, however the bytes arrive", () => {
  const bytes = [...frame({ type: "keepalive" }), ...frame({ type: "audio", rate: 24000 }, [1, 2, 3, 4]), ...frame({ type: "cut" })];
  const parse = soundParser(), found = [];
  for (let i = 0; i < bytes.length; i += 7) found.push(...parse(Uint8Array.from(bytes.slice(i, i + 7))));
  expect(found.map(f => f.type)).toEqual(["keepalive", "audio", "cut"]);
  expect(found[1].rate).toBe(24000);
  expect([...found[1].pcm]).toEqual([1, 2, 3, 4]);
});
