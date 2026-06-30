/** Turn an arbitrary form name into a URL-safe slug, e.g. "Lead Registration" -> "lead-registration". */
export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // non-alphanumerics become hyphens
    .replace(/^-+|-+$/g, '') // trim leading/trailing hyphens
    .slice(0, 80);
}
