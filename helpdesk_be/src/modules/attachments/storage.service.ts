import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Storage } from '@google-cloud/storage';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';

@Injectable()
export class StorageService {
  constructor(private readonly config: ConfigService) {}

  async save(buffer: Buffer, mimeType: string): Promise<string> {
    const key = `${randomUUID()}-${Date.now()}`;
    if (this.config.get('STORAGE_DRIVER') === 'gcs') {
      await this.getBucket().file(key).save(buffer, {
        contentType: mimeType,
        resumable: false,
      });
      return key;
    }

    const path = join(this.config.getOrThrow<string>('STORAGE_ROOT'), key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, buffer);
    return key;
  }

  async read(key: string): Promise<Buffer> {
    if (this.config.get('STORAGE_DRIVER') === 'gcs') {
      const [contents] = await this.getBucket().file(key).download();
      return contents;
    }
    return readFile(join(this.config.getOrThrow<string>('STORAGE_ROOT'), key));
  }

  async signedUrl(key: string): Promise<string> {
    if (this.config.get('STORAGE_DRIVER') !== 'gcs') {
      return key;
    }
    const [url] = await this.getBucket().file(key).getSignedUrl({
      action: 'read',
      expires: Date.now() + 60_000,
    });
    return url;
  }

  private getBucket() {
    const storage = new Storage({
      ...(this.config.get<string>('GCS_PROJECT_ID')
        ? { projectId: this.config.getOrThrow<string>('GCS_PROJECT_ID') }
        : {}),
      ...(this.config.get<string>('GOOGLE_APPLICATION_CREDENTIALS')
        ? { keyFilename: this.config.getOrThrow<string>('GOOGLE_APPLICATION_CREDENTIALS') }
        : {}),
    });
    return storage.bucket(this.config.getOrThrow<string>('GCS_BUCKET'));
  }
}
