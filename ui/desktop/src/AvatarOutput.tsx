/** An output window (/?surface=display&bg=green or bg=clear): the avatar alone, for OBS or a second screen. No
 *  buttons, no room. It paints her stream, so what it shows is what every output gets. Clear is the same green
 *  stream with the green made see-through here (chromaKey.ts); OBS shows a clear page as transparent.
 *
 *  It also keeps her renderer page, unseen, so she is drawn with no other window open. Opening it asks for the green
 *  background; choosing Room on the avatar view afterwards puts the room in this window too (she has one stream). */
import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { useAvatarBackground, withBackground } from "./avatarBackground";
import { toRgba } from "./chromaKey";
import { frames } from "./robot/StreamView";
import type { OutputBg } from "./robot/pages/outputs/outputWindow";
import "./avatar-output.css";

const RETRY_MS = 1500, LOOK_MS = 6000;

export function AvatarOutput({ bg }: { bg: OutputBg }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [renderer, setRenderer] = useState("");
  const { background } = useAvatarBackground("green");   // asked for on arrival; every page showing her follows, and this one follows them
  useEffect(() => {
    const read = () => api<{ renderer_url?: string }>("/api/avatar").then(a => setRenderer(a.renderer_url ?? ""), () => undefined);   // a new look is a new page
    read(); const timer = setInterval(read, LOOK_MS);
    document.documentElement.classList.toggle("avatar-output-clear", bg === "clear");
    return () => clearInterval(timer);
  }, [bg]);
  useEffect(() => {
    const stop = new AbortController();
    (async () => {
      while (!stop.signal.aborted) {              // a stream that ends (a restart, a new size) is read again
        try {
          for await (const { width, height, bytes } of frames("/api/avatar/stream", stop.signal)) {
            const c = canvas.current; if (!c || !width) continue;
            if (c.width !== width || c.height !== height) { c.width = width; c.height = height; }
            const g = c.getContext("2d")!, image = g.createImageData(width, height);
            toRgba(bytes, image.data, bg === "clear");
            g.putImageData(image, 0, 0);
          }
        } catch { /* not there yet: tried again */ }
        await new Promise(resolve => setTimeout(resolve, RETRY_MS));
      }
    })();
    return () => stop.abort();
  }, [bg]);
  return <div className="avatar-output" data-bg={bg}>
    {renderer ? <iframe title="Avatar renderer" aria-hidden="true" tabIndex={-1} src={withBackground(renderer, background ?? "green")} /> : null}
    <canvas ref={canvas} aria-label="Avatar" />
  </div>;
}
