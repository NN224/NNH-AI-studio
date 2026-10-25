interface ParsedComment {
  text: string;
  original: string | null;
}

// Google stores translated reviews as "(Translated by Google) <text> (Original) <original>".
const TRANSLATED_MARKERS = ["(Translated by Google)", "(ترجمة من Google)"];
const ORIGINAL_MARKERS = ["(Original)", "(النص الأصلي)"];

function findMarker(
  value: string,
  markers: string[],
): { index: number; length: number } | null {
  for (const marker of markers) {
    const index = value.indexOf(marker);
    if (index !== -1) return { index, length: marker.length };
  }
  return null;
}

/** Splits Google's translated-review block into the translation and the original; no marker means plain text. */
export function parseTranslatedComment(comment: string): ParsedComment {
  const translated = findMarker(comment, TRANSLATED_MARKERS);
  if (translated === null) return { text: comment, original: null };

  const afterTranslated = comment.slice(translated.index + translated.length);
  const original = findMarker(afterTranslated, ORIGINAL_MARKERS);
  const text = (
    original === null
      ? afterTranslated
      : afterTranslated.slice(0, original.index)
  ).trim();
  const originalText =
    original === null
      ? ""
      : afterTranslated.slice(original.index + original.length).trim();

  return { text, original: originalText === "" ? null : originalText };
}
