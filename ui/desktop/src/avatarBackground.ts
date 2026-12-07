/** What is behind the avatar in her stream: one choice for every screen showing her (backend/avatar_background.py). */
import { useEffect, useState } from "react";
import { api } from "./api";

export type Background = "room" | "green";
type Reply = { background: Background };

/** The renderer page's address, asking the engine for this background. Every page that shows her must ask for the
 *  same one: each of them draws frames into her one stream. */
export const withBackground = (url: string, background: Background | null) =>
  url && background && background !== "room" ? `${url}${url.includes("?") ? "&" : "?"}bg=${background}` : url;

/** `background` is null on a backend without the choice (then there is nothing to choose). It is read again every
 *  few seconds: another window, or an output window opened in OBS, may change it. `first` sets it on arrival. */
export function useAvatarBackground(first?: Background) {
  const [background, setBackground] = useState<Background | null>(null);
  const ask = (next?: Background) => api<Reply>("/api/avatar/background", next && { background: next }).then(r => setBackground(r.background), () => undefined);
  useEffect(() => {
    void ask(first); const timer = setInterval(() => void ask(), 3000);
    return () => clearInterval(timer);
  }, [first]);
  return { background, choose: ask as (next: Background) => Promise<void> };
}
