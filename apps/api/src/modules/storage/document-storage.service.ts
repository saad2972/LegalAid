import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';
import type { Env } from '../../config/env';

/**
 * Local-disk implementation of the "swappable storage" idea from the
 * architecture doc (which describes MinIO/S3 — overridden for this project to
 * plain disk, see Backend_progress.md Chunk 7). Keeping put/get/delete behind
 * this one class means a future S3 swap only touches this file.
 *
 * Path safety: every path this service touches is built server-side from a
 * uuid it generates itself (or a storageKey already validated as such by the
 * caller) — never from client-supplied input like the original filename, so
 * there is no path-traversal surface.
 */
@Injectable()
export class DocumentStorageService {
  private readonly baseDir: string;

  constructor(private readonly config: ConfigService<Env, true>) {
    // Resolved relative to apps/api's own working directory (where `nest start`
    // runs from), matching the existing UPLOAD_DIR convention in env.ts.
    this.baseDir = path.resolve(process.cwd(), this.config.get('UPLOAD_DIR', { infer: true }));
  }

  /** Builds a fresh, collision-proof storage key: "{caseId}/{uuid}.{ext}". */
  buildStorageKey(caseId: string, extension: string): string {
    return `${caseId}/${randomUUID()}${extension}`;
  }

  async put(buffer: Buffer, storageKey: string): Promise<void> {
    const fullPath = this.resolvePath(storageKey);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);
  }

  async get(storageKey: string): Promise<Buffer> {
    return fs.readFile(this.resolvePath(storageKey));
  }

  async delete(storageKey: string): Promise<void> {
    await fs.rm(this.resolvePath(storageKey), { force: true });
  }

  /**
   * Joins the uuid-based key onto the base upload directory and confirms the
   * result never escapes it — storageKey always comes from our own
   * buildStorageKey/Prisma row, never directly from a request, but this check
   * costs nothing and keeps the guarantee explicit rather than assumed.
   */
  private resolvePath(storageKey: string): string {
    const fullPath = path.resolve(this.baseDir, storageKey);
    if (!fullPath.startsWith(this.baseDir + path.sep)) {
      throw new Error('Refusing to resolve a storage key outside the upload directory.');
    }
    return fullPath;
  }
}
