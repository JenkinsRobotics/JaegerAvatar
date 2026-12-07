/** Every page of the original Studio, in its two categories, shown framed from the Studio's own server (./run.sh starts it).
    `studio` is the Studio's name for the page: a row in its sidebar, or "settings". */
// ponytail: one fixed address; make it a setting if the Studio ever runs elsewhere.
export const STUDIO_URL = "http://127.0.0.1:8790";
const space = (id: string, studio: string, label: string, icon: string) => ({ id: `studio-${id}`, studio, label, icon });
export const STUDIO_SECTIONS = [
  { id: "studio", title: "Studio", icon: "home", items: [
    space("home", "home", "Studio", "home"),
    space("outputs", "paneOutputs", "Outputs", "display"),
    space("inputs", "paneInputs", "Inputs", "mic"),
    space("agent", "paneAgent", "Agent controls", "brain"),
    space("how", "paneHow", "How this is animated", "info"),
    space("assets", "assets", "Pack assets", "layers"),
    space("config", "agentic", "Agent config", "character"),
    space("perform", "perform", "Perform", "play"),
    space("tools", "studio", "Studio tools", "wrench"),
    space("settings", "settings", "Studio settings", "settings"),
  ] },
  { id: "studio-library", title: "Studio library", icon: "library", items: [
    space("library", "avatarLibrary", "Avatar library", "library"),
    space("flow", "dataFlow", "Data flow", "dashboard"),
    space("multimodal", "/multimodal.html", "Multimodal", "sparkles"),
    space("demos", "/demo-packs.html", "Demo packs", "film"),
  ] },
];
export const STUDIO_SPACES = STUDIO_SECTIONS.flatMap(s => s.items);
