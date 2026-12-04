const graphemes = new Intl.Segmenter('en', { granularity: 'grapheme' });

/** Splits a string into user-perceived characters, so emoji and accents count as one. */
export function toGraphemes(text: string): string[] {
  return Array.from(graphemes.segment(text), (s) => s.segment);
}

/** Turns a review's Markdown body into plain-text paragraphs. */
export function toParagraphs(markdown: string): string[] {
  const plain = markdown
    .replace(/\r\n?/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/^\s{0,3}(?:#{1,6}|>)\s?/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(\*|_|`)(.+?)\1/g, '$2');

  return plain
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/** Review length in characters, ignoring formatting and paragraph breaks. */
export function textLength(paragraphs: string[]): number {
  return toGraphemes(paragraphs.join(' ')).length;
}
