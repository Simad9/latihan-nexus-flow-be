/**
 * Generates a clean URL slug from a title string.
 * Example: "Nodewave Core System" -> "nodewave-core-system"
 */
export function generateSlug(title: string): string {
  const cleanTitle = title
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics
    .replace(/[^a-z0-9\s-]/g, '') // remove special chars
    .replace(/[\s-]+/g, '-') // replace spaces/hyphens with single hyphen
    .replace(/^-+|-+$/g, ''); // trim leading/trailing hyphens

  return cleanTitle || 'project';
}
