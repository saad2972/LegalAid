import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { Alert } from './Alert';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic'];
const ALLOWED_TYPES_LABEL = 'PDF, JPG, PNG, HEIC';

export interface FileUploadZoneProps {
  onFileSelected: (file: File) => void;
  uploading?: boolean;
  progress?: number;
  className?: string;
}

function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return `This file type isn't supported. Please upload a ${ALLOWED_TYPES_LABEL} file.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'This file is too large. Files must be under 10MB.';
  }
  return null;
}

export function FileUploadZone({ onFileSelected, uploading = false, progress, className }: FileUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFile(file: File) {
    const validationError = validateFile(file);
    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }
    setError(null);
    setSelectedFile(file);
    onFileSelected(file);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) handleFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  function clearSelection() {
    setSelectedFile(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className={cn('space-y-3', className)}>
      {error && <Alert variant="danger" title={error} />}

      {!selectedFile ? (
        <div
          data-drag-active={dragActive}
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={cn(
            'border-2 border-dashed border-border-strong rounded-lg p-8',
            'flex flex-col items-center justify-center gap-3 text-center',
            'transition-colors duration-fast',
            'hover:border-brand-primary hover:bg-brand-primary-subtle',
            'data-[drag-active=true]:border-brand-primary data-[drag-active=true]:bg-brand-primary-subtle',
          )}
        >
          <Upload className="w-8 h-8 text-content-secondary" aria-hidden="true" />
          <p className="text-sm text-content-body">
            Drop your file here, or{' '}
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="font-medium text-content-link hover:text-content-link-hover hover:underline"
            >
              choose a file
            </button>
          </p>
          <p className="text-xs text-content-secondary">{ALLOWED_TYPES_LABEL} · Max 10MB</p>
          <input
            ref={inputRef}
            type="file"
            accept={ALLOWED_MIME_TYPES.join(',')}
            onChange={handleInputChange}
            className="sr-only"
            aria-label="Choose a file to upload"
          />
        </div>
      ) : (
        <div className="border border-border rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-content-primary truncate">{selectedFile.name}</p>
              <p className="text-xs text-content-secondary">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
            {!uploading && (
              <Button variant="ghost" size="sm" onClick={clearSelection} aria-label="Remove file">
                <X className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
          {uploading && progress !== undefined && (
            <div
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Uploading document"
              className="w-full h-2 bg-surface-sunken rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-brand-primary transition-all duration-base ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
