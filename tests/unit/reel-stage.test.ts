import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe('reel stage', () => {
  it('lives outside the pages and is absent from the published build', () => {
    const html = readFileSync('src/reel/stage.html', 'utf8');
    const css = readFileSync('src/reel/stage.css', 'utf8');
    expect(html).not.toContain('reveal-reduced-motion');
    expect(css).toContain('#0e0c12');
    expect(css).toContain('#f6f0e6');
    expect(css).toContain('#ffc65c');
    expect(css).toContain('#ff6b95');
    expect(css).toContain('#5ad8cb');
    expect(css).toContain('Bebas Neue');
    expect(css).toContain('Libre Baskerville');
    expect(html.includes('src/pages') || html.includes('src\\pages')).toBe(false);

    execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
      stdio: 'pipe',
      timeout: 180_000,
    });
    const published = walk('dist');
    expect(published.some((file) => file.endsWith('stage.html'))).toBe(false);
    expect(published.some((file) => file.endsWith('.mp4'))).toBe(false);
  }, 180_000);
});
