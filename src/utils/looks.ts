/** The looks of theme.css. The first one is the default. */
export const looks = [
  { id: "ultraviolet", name: "Ultraviolet", hint: "Lilac and lime. The line glows.", chrome: ["#cbb0f7", "#2b1450"] },
  { id: "phosphor", name: "Phosphor", hint: "An old oscilloscope. A dot sweeps the screen.", chrome: ["#bfe3c7", "#07150d"] },
  { id: "riso", name: "Riso", hint: "A two-ink poster. The wave is made of bars.", chrome: ["#ffcf38", "#1d4a36"] },
  { id: "dusk", name: "Dusk", hint: "Late-night radio. The wave has echoes.", chrome: ["#ffb08e", "#4b1733"] },
] as const;

export type Look = (typeof looks)[number]["id"];
export const toLook = (value?: string): Look => looks.find(({ id }) => id === value)?.id ?? looks[0].id;
