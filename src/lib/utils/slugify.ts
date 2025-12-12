export function slugify(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')      // spaces → hyphens
    .replace(/[^\w\-]+/g, '')  // remove special chars
    .replace(/\-+/g, '-');     // collapse multiple hyphens
}