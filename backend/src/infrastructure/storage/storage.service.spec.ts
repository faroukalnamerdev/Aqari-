import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MAX_IMAGE_SIZE_BYTES, StorageService } from './storage.service';

describe('StorageService image validation', () => {
  let storage: StorageService;

  beforeEach(() => {
    const config = {
      get: jest.fn(() => undefined),
    } as unknown as ConfigService;
    storage = new StorageService(config);
  });

  it('accepts valid PNG buffer with matching magic bytes', () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(() =>
      storage.validateImageFile({
        originalname: 'living-room.png',
        mimetype: 'image/png',
        size: pngHeader.length,
        buffer: pngHeader,
      }),
    ).not.toThrow();
  });

  it('accepts valid JPEG buffer with matching magic bytes', () => {
    const jpgBuffer = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(16)]);
    expect(() =>
      storage.validateImageFile({
        originalname: 'facade.jpg',
        mimetype: 'image/jpeg',
        size: jpgBuffer.length,
        buffer: jpgBuffer,
      }),
    ).not.toThrow();
  });

  it('rejects unsupported MIME types', () => {
    expect(() =>
      storage.validateImageFile({
        originalname: 'payload.svg',
        mimetype: 'image/svg+xml',
        size: 64,
        buffer: Buffer.alloc(64),
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects files exceeding 5 MB', () => {
    const buf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(() =>
      storage.validateImageFile({
        originalname: 'huge.png',
        mimetype: 'image/png',
        size: MAX_IMAGE_SIZE_BYTES + 1,
        buffer: buf,
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects spoofed MIME type whose magic bytes do not match', () => {
    const fakePng = Buffer.from('this-is-not-really-a-png-file');
    expect(() =>
      storage.validateImageFile({
        originalname: 'evil.png',
        mimetype: 'image/png',
        size: fakePng.length,
        buffer: fakePng,
      }),
    ).toThrow(BadRequestException);
  });
});
