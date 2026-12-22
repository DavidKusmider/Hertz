/** Only web addresses. What people write is never trusted: no javascript:, no data:. */
const ADDRESS = /https?:\/\/[^\s<>"“”]+/gi;

/** The text in pieces: every address that can be opened, and what is between them. */
export function splitLinks(text: string): { text: string, href?: string }[] {
  const pieces: { text: string, href?: string }[] = [];
  let end = 0;
  for (const { 0: found, index } of text.matchAll(ADDRESS)) {
    // The dot or the bracket that closes a sentence is not a part of the address.
    let address = found.replace(/[.,;:!?'’»]+$/, "");
    if (address.endsWith(")") && !address.includes("(")) address = address.replace(/\)+[.,;:!?]*$/, "");
    if (!URL.canParse(address)) continue;
    pieces.push({ text: text.slice(end, index) }, { text: address, href: new URL(address).href });
    end = index + address.length;
  }
  pieces.push({ text: text.slice(end) });
  return pieces.filter((piece) => piece.text);
}
export const linksOf = (text: string) => splitLinks(text).flatMap(({ href }) => href ?? []);
