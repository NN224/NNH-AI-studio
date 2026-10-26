/** Splits a title around its hand-picked orange phrase (a blind word cut broke Arabic phrases). */
export function splitTitle(
  title: string,
  accent: string,
): { before?: string; accent: string; after?: string } {
  const at = title.indexOf(accent);
  if (accent === "" || at < 0) return { accent: title };
  const before = title.slice(0, at).trim();
  const after = title.slice(at + accent.length).trim();
  return {
    accent,
    ...(before !== "" ? { before } : {}),
    ...(after !== "" ? { after } : {}),
  };
}
