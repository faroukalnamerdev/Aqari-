import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import * as path from 'path';

export interface UploadedFileInput {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface StoredFileResult {
  storageKey: string;
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const ALLOWED_IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function matchesImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) {
    return false;
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    const riff = buffer.subarray(0, 4).toString('ascii');
    const webp = buffer.subarray(8, 12).toString('ascii');
    return riff === 'RIFF' && webp === 'WEBP';
  }
  return false;
}

/**
 * Shared local file storage adapter for property images.
 * Validates MIME type, file size, and magic-byte header before writing to disk.
 * Never trusts user-supplied filenames or paths.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly baseDir: string;
  private readonly publicPrefix: string;

  constructor(private readonly configService: ConfigService) {
    const configuredDir = this.configService.get<string>('STORAGE_LOCAL_DIR');
    this.baseDir = path.resolve(configuredDir || path.join(process.cwd(), 'uploads'));
    const configuredPrefix = this.configService.get<string>('STORAGE_PUBLIC_PREFIX') || '/uploads';
    this.publicPrefix = configuredPrefix.replace(/\/+$/, '');
  }

  getUploadBaseDir(): string {
    return this.baseDir;
  }

  validateImageFile(file: UploadedFileInput): void {
    if (!file || !file.buffer || file.size <= 0) {
      throw new BadRequestException('Empty file upload is not allowed.');
    }
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException(
        `Unsupported image type "${file.mimetype}". Allowed types: JPEG, PNG, WebP.`,
      );
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestException(
        `Image "${file.originalname}" exceeds the maximum allowed size of 5 MB.`,
      );
    }
    if (!matchesImageMagicBytes(file.buffer, file.mimetype)) {
      throw new BadRequestException(
        `File "${file.originalname}" content does not match declared image type "${file.mimetype}".`,
      );
    }
  }

  async savePropertyImage(
    propertyId: string,
    file: UploadedFileInput,
  ): Promise<StoredFileResult> {
    this.validateImageFile(file);

    const safePropertyId = propertyId.replace(/[^a-zA-Z0-9-]/g, '');
    const ext = ALLOWED_IMAGE_EXTENSIONS[file.mimetype] || '.bin';
    const fileName = `${randomUUID()}${ext}`;
    const storageKey = `properties/${safePropertyId}/${fileName}`;
    const absoluteTarget = this.resolveSafePath(storageKey);

    await mkdir(path.dirname(absoluteTarget), { recursive: true });
    await writeFile(absoluteTarget, file.buffer);

    return {
      storageKey,
      url: `${this.publicPrefix}/${storageKey}`,
      originalName: path.basename(file.originalname).slice(0, 200),
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };
  }

  async deleteFile(storageKey: string): Promise<void> {
    try {
      const absoluteTarget = this.resolveSafePath(storageKey);
      await unlink(absoluteTarget);
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err?.code !== 'ENOENT') {
        this.logger.warn(`Could not remove stored file "${storageKey}": ${err?.message}`);
      }
    }
  }

  private resolveSafePath(storageKey: string): string {
    const normalized = storageKey.replace(/^\/+/, '');
    const resolved = path.resolve(this.baseDir, normalized);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new BadRequestException('Invalid storage key.');
    }
    return resolved;
  }
}
