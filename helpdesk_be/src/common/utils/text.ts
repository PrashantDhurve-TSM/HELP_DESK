// Escapes regex metacharacters so user search input can never build a regex
// (prevents ReDoS such as "(a+)+$" reaching MongoDB's $regex engine).
export function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
