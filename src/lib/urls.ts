/** Prefixes a site-relative path with the configured base path, e.g. `reviews/x/` → `/QuickCritic/reviews/x/`. */
export function withBase(path = '', base: string = import.meta.env.BASE_URL): string {
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return prefix + path.replace(/^\/+/, '');
}

export function reviewPath(slug: string, base?: string): string {
  return withBase(`reviews/${slug}/`, base);
}

/** CSS view-transition names must not start with a digit, so slugs get a prefix. */
export function titleTransitionName(slug: string): string {
  return `title-${slug}`;
}
