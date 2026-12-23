import fs from 'fs/promises';
import path from 'path';
import { createReadStream, existsSync } from 'fs';
import { randomUUID } from 'crypto';
import { env } from '../../config/env.js';
import { isSafeRelativePath } from './mediaPaths.js';

/**
 * Storage interface — LocalDisk now (the VPS volume); swap to R2/S3 later without rewriting callers.
 * Every method takes a posix path relative to the upload root and refuses anything that could escape it.
 */
export class LocalDiskStorage {
  constructor(rootDir = env.uploadDir, publicBase = env.publicUploadUrl) {
    this.rootDir = path.resolve(rootDir);
    this.publicBase = publicBase.replace(/\/$/, '');
  }

  resolve(relativePath) {
    if (!isSafeRelativePath(relativePath)) throw new Error(`Unsafe storage path: ${relativePath}`);
    const abs = path.resolve(this.rootDir, relativePath);
    if (abs !== this.rootDir && !abs.startsWith(this.rootDir + path.sep)) {
      throw new Error(`Unsafe storage path: ${relativePath}`);
    }
    return abs;
  }

  /** Writes via a temp file + rename so a crash never leaves a half-written image behind. */
  async put(relativePath, buffer, _options = {}) {
    const abs = this.resolve(relativePath);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    const tmp = `${abs}.${randomUUID()}.tmp`;
    try {
      await fs.writeFile(tmp, buffer);
      await fs.rename(tmp, abs);
    } catch (err) {
      await fs.unlink(tmp).catch(() => {});
      throw err;
    }
    return { path: relativePath, url: this.publicUrl(relativePath) };
  }

  async get(relativePath) {
    return fs.readFile(this.resolve(relativePath));
  }

  /** Deletes the file and any folders it leaves empty (up to, never including, the upload root). */
  async delete(relativePath) {
    let abs;
    try {
      abs = this.resolve(relativePath);
    } catch {
      return false;
    }
    try {
      await fs.unlink(abs);
    } catch {
      return false;
    }
    await this.pruneEmptyDirs(path.dirname(abs));
    return true;
  }

  async pruneEmptyDirs(startDir) {
    let dir = startDir;
    while (dir.startsWith(this.rootDir + path.sep)) {
      try {
        await fs.rmdir(dir); // fails if not empty, which is exactly when we stop
      } catch {
        return;
      }
      dir = path.dirname(dir);
    }
  }

  publicUrl(relativePath) {
    return `${this.publicBase}/${relativePath.split(path.sep).join('/')}`;
  }

  exists(relativePath) {
    try {
      return existsSync(this.resolve(relativePath));
    } catch {
      return false;
    }
  }

  async stat(relativePath) {
    try {
      return await fs.stat(this.resolve(relativePath));
    } catch {
      return null;
    }
  }

  stream(relativePath) {
    return createReadStream(this.resolve(relativePath));
  }

  /** Every file under the upload root as posix relative paths (used by maintenance scripts). */
  async listAll() {
    const out = [];
    const walk = async (dir) => {
      let entries = [];
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) await walk(abs);
        else if (entry.isFile() && !entry.name.startsWith('.') && !entry.name.endsWith('.tmp')) {
          out.push(path.relative(this.rootDir, abs).split(path.sep).join('/'));
        }
      }
    };
    await walk(this.rootDir);
    return out;
  }
}

let singleton;
export function getStorage() {
  if (!singleton) singleton = new LocalDiskStorage();
  return singleton;
}
