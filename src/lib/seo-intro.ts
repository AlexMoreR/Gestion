export type SeoSegment = string | { text: string; href: string };

// Primera frase del texto SEO (solo texto, sin enlaces) para la línea de arriba; el texto completo va al final.
export function seoIntroSentence(paragraphs: SeoSegment[][]): string {
  const first = paragraphs[0]?.[0];
  if (typeof first !== "string") return "";
  const end = first.search(/[.!?](\s|$)/);
  return (end === -1 ? first : first.slice(0, end + 1)).trim();
}
