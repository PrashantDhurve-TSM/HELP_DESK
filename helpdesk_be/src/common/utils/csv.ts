// Neutralizes CSV formula injection (cells starting with = + @) so exports
// cannot execute formulas when opened in Excel; quotes commas and quotes.
export function escapeCsvCell(value: string): string {
  const escaped = /^[=+@]/.test(value) ? `'${value}` : value;
  return `"${escaped.replaceAll('"', '""')}"`;
}
