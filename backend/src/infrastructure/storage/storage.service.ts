import { BadRequestException, Injectable } from '@nestjs/common';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, extname, dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

/**
 * Shared file upload / object storage service skeleton.
 * TODO: Implement provider-backed upload, validation, and signed URL generation.
 */
export interface UploadedFileInput {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface StoredFile {
  storageKey: string;
  url: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

@Injectable()
export class StorageService {
  validateImageFile(file: UploadedFileInput): void {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Only JPEG, PNG, and WebP images are allowed.');
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new BadRequestException('Each image must be 5 MB or smaller.');
    }
  }

  async savePropertyImage(propertyId: string, file: UploadedFileInput): Promise<StoredFile> {
    this.validateImageFile(file);
    const storageKey = `properties/${propertyId}/${randomUUID()}${extname(file.originalname).toLowerCase()}`;
    const absolutePath = join(process.cwd(), 'uploads', storageKey);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer);
    return {
      storageKey,
      url: `/uploads/${storageKey}`,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };
  }

  async deleteFile(storageKey: string): Promise<void> {
    const absolutePath = join(process.cwd(), 'uploads', storageKey);
    await unlink(absolutePath).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}
