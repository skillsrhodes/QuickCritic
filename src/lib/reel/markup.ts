import { EFFECTS, type EffectName } from '../effects';
import { buildReveal, type RevealLetter } from '../reveal';

export interface RevealMarkup {
  html: string;
  unit: string;
  duration: number;
  stagger: number;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === '&') return '&amp;';
    if (char === '<') return '&lt;';
    if (char === '>') return '&gt;';
    if (char === '"') return '&quot;';
    return '&#39;';
  });
}

function letterStyle(letter: RevealLetter): string {
  const parts = [`--i:${letter.i}`];
  if (letter.x !== undefined) parts.push(`--x:${letter.x}`, `--y:${letter.y}`, `--r:${letter.r}`);
  return parts.join(';');
}

/**
 * HTML for one card. Uses the effect's full stagger unless `capped`, which applies the
 * page's 3-second limit.
 */
export function revealMarkup(
  paragraphs: string[],
  effect: EffectName,
  seed: string,
  { capped = false } = {},
): RevealMarkup {
  const model = buildReveal(paragraphs, effect, seed);
  const spec = EFFECTS[effect];
  const fullStagger = model.unitCount > 1 ? spec.maxStagger : 0;
  const stagger = capped ? model.timing.stagger : fullStagger;
  const html = model.paragraphs
    .map((paragraph) => {
      if (model.unit === 'block') {
        return `<p class="u" style="--i:${paragraph.i}">${escapeHtml(paragraph.text)}</p>`;
      }
      const words = paragraph.words
        .map((word, index) => {
          const gap = index > 0 ? ' ' : '';
          if (model.unit === 'word') {
            return `${gap}<span class="w u" style="--i:${word.i}">${escapeHtml(word.text)}</span>`;
          }
          const letters = (word.letters ?? [])
            .map((letter) => `<span class="u" style="${letterStyle(letter)}">${escapeHtml(letter.ch)}</span>`)
            .join('');
          return `${gap}<span class="w">${letters}</span>`;
        })
        .join('');
      return `<p>${words}</p>`;
    })
    .join('');
  return { html, unit: model.unit, duration: spec.duration, stagger };
}
