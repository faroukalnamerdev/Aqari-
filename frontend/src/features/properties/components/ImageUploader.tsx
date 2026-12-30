import React, { useRef, useState } from 'react';
import { Alert, Badge, Button } from '@shared/components';
import { resolveMediaUrl } from '../services';
import type { PropertyImageItem } from '../types';

export interface LocalImageItem {
  id: string;
  file: File;
  previewUrl: string;
}

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES_TOTAL = 12;

export interface ImageUploaderProps {
  existingImages: PropertyImageItem[];
  localImages: LocalImageItem[];
  primaryLocalId: string | null;
  onAddLocalImages: (items: LocalImageItem[]) => void;
  onRemoveLocalImage: (id: string) => void;
  onSelectPrimaryLocal: (id: string) => void;
  onRemoveExistingImage?: (imageId: string) => void;
  onSelectPrimaryExisting?: (imageId: string) => void;
  busy?: boolean;
}

function formatSizeKb(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImageUploader({
  existingImages,
  localImages,
  primaryLocalId,
  onAddLocalImages,
  onRemoveLocalImage,
  onSelectPrimaryLocal,
  onRemoveExistingImage,
  onSelectPrimaryExisting,
  busy = false,
}: ImageUploaderProps): React.ReactElement {
  const inputRef = useRef<HTMLInputElement>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const totalCount = existingImages.length + localImages.length;

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const errors: string[] = [];
    const accepted: LocalImageItem[] = [];
    const remainingSlots = MAX_IMAGES_TOTAL - totalCount;

    if (remainingSlots <= 0) {
      setValidationErrors([`You can upload at most ${MAX_IMAGES_TOTAL} images per property.`]);
      return;
    }

    for (const file of Array.from(fileList)) {
      if (accepted.length >= remainingSlots) {
        errors.push(`Limit reached: only ${MAX_IMAGES_TOTAL} images are allowed per property.`);
        break;
      }
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        errors.push(`"${file.name}" was skipped: only JPEG, PNG, and WebP images are allowed.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        errors.push(`"${file.name}" was skipped: maximum file size is 5 MB.`);
        continue;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setValidationErrors(errors);
    if (accepted.length > 0) {
      onAddLocalImages(accepted);
    }
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div className="form-stack">
      <div
        className="upload-dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFilesSelected(e.dataTransfer.files);
        }}
      >
        <p style={{ margin: '0 0 6px', fontWeight: 600 }}>
          Upload property photos ({totalCount}/{MAX_IMAGES_TOTAL})
        </p>
        <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: '0.84rem' }}>
          JPEG, PNG, or WebP · Max 5 MB per image · Drag &amp; drop or choose files
        </p>
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(',')}
          multiple
          hidden
          onChange={(e) => handleFilesSelected(e.target.files)}
        />
        <Button
          variant="secondary"
          disabled={busy || totalCount >= MAX_IMAGES_TOTAL}
          onClick={() => inputRef.current?.click()}
        >
          Choose images
        </Button>
      </div>

      {validationErrors.length > 0 && (
        <Alert
          variant="error"
          message="Some images could not be added:"
          errors={validationErrors}
        />
      )}

      {(existingImages.length > 0 || localImages.length > 0) && (
        <div className="image-grid">
          {existingImages.map((img) => {
            const isMain = img.isPrimary && !primaryLocalId;
            return (
              <div className={`image-card ${isMain ? 'is-primary' : ''}`} key={img.id}>
                <img src={resolveMediaUrl(img.url)} alt={img.originalName} />
                <div className="image-card-meta">
                  <div className="image-card-name" title={img.originalName}>
                    {img.originalName}
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: '0.74rem' }}>
                    {formatSizeKb(img.sizeBytes)} · Uploaded
                  </div>
                  <div className="image-card-actions">
                    {isMain ? (
                      <Badge tone="success">Main image</Badge>
                    ) : (
                      onSelectPrimaryExisting && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={busy}
                          onClick={() => onSelectPrimaryExisting(img.id)}
                        >
                          Set main
                        </Button>
                      )
                    )}
                    {onRemoveExistingImage && (
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => onRemoveExistingImage(img.id)}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {localImages.map((item) => {
            const isMain = primaryLocalId === item.id;
            return (
              <div className={`image-card ${isMain ? 'is-primary' : ''}`} key={item.id}>
                <img src={item.previewUrl} alt={item.file.name} />
                <div className="image-card-meta">
                  <div className="image-card-name" title={item.file.name}>
                    {item.file.name}
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: '0.74rem' }}>
                    {formatSizeKb(item.file.size)} · Ready to upload
                  </div>
                  <div className="image-card-actions">
                    {isMain ? (
                      <Badge tone="success">Main image</Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() => onSelectPrimaryLocal(item.id)}
                      >
                        Set main
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busy}
                      onClick={() => onRemoveLocalImage(item.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
