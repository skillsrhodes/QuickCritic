import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('deploy workflow', () => {
  it('does not publish Reels', () => {
    const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
    const readme = readFileSync('README.md', 'utf8');

    expect(workflow).not.toMatch(/publish-reels|reel:approve|instagram/i);
    expect(pkg.scripts.reel).toBeTruthy();
    expect(pkg.scripts['reel:approve']).toBeTruthy();
    expect(readme).toContain('npm run reel --');
    expect(readme).toContain('npm run reel:approve --');
    expect(readme).toContain('INSTAGRAM_ACCESS_TOKEN');
    expect(readme).toContain('INSTAGRAM_USER_ID');
    expect(readme).toMatch(/does not post/i);
  });
});