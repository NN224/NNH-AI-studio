// lib/assistant/reports/text-checks.ts
// Checks shared by the report kinds a model writes: the numbers a text states, and the clean-up
// that takes emojis and exclamation marks out of model text.

const INDIC_DIGIT = /[٠-٩۰-۹]/g;

/** Every number written in a text, with Arabic-Indic digits and separators normalised. */
export function numbersIn(text: string): number[] {
  const normal = text
    // Both digit blocks end in 0-9 in their low four bits.
    .replace(INDIC_DIGIT, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(/٫/g, ".")
    .replace(/(\d)[,٬](?=\d{3}(?!\d))/g, "$1");
  return (normal.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/** True when every number in text is also written in source. */
export function numbersAreKnown(text: string, source: string): boolean {
  const allowed = new Set(numbersIn(source));
  return numbersIn(text).every((n) => allowed.has(n));
}

/** One line of model text without emojis, exclamation marks or repeated spaces. */
export function cleanModelText(text: string): string {
  return text
    .replace(/\p{Extended_Pictographic}|‍|️/gu, "")
    .replace(/[!¡]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
