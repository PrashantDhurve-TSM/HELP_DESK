import { fileTypeFromBuffer } from 'file-type';

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain']);

export async function validateUpload(buffer: Buffer): Promise<string> {
  const fileType = await fileTypeFromBuffer(buffer);
  if (!fileType || !allowedTypes.has(fileType.mime)) {
    throw new Error('Unsupported attachment type');
  }
  return fileType.mime;
}
