/** One Studio page inside the main app. The frame stays loaded while moving between the Studio's pages, so the Studio keeps its state. */
import { useEffect, useRef, useState } from "react";
import { STUDIO_URL } from "./spaces";
import "./studio.css";

export function StudioFrame({ page }: { page: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [up, setUp] = useState<boolean | null>(null);
  const show = () => frame.current?.contentWindow?.postMessage({ studioPage: page }, STUDIO_URL);
  useEffect(() => {
    let current = true, retry: ReturnType<typeof setTimeout>;
    const check = () => fetch(`${STUDIO_URL}/health`, { mode: "no-cors" })
      .then(() => { if (current) setUp(true); }, () => { if (current) { setUp(false); retry = setTimeout(check, 3000); } });
    void check();
    return () => { current = false; clearTimeout(retry); };
  }, []);
  useEffect(show, [page]);
  if (!up) return <p className="studio-frame-note" role="status">{up === null ? "Opening the Studio…"
    : `The Studio is not running at ${STUDIO_URL}. ./run.sh starts it with the app; this page opens when it answers.`}</p>;
  return <iframe ref={frame} className="studio-frame" title="Jaeger Avatar Studio" src={`${STUDIO_URL}/?embed=1`} allow="microphone; camera; autoplay; display-capture" onLoad={show} />;
}
