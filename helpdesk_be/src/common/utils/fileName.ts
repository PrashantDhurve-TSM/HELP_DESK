// Strips control characters from a stored file name so it can be placed in
// response headers without enabling CRLF header injection.
export function sanitizeFileName(name: string): string {
  return name.replace(/[\u0000-\u001f\u007f]/g, '').trim() || 'download';
}
