/**
 * Manual magic-byte sniffing for the 4 allowed upload types (NFR-S11, FR-057).
 *
 * Why hand-rolled instead of the `file-type` npm package: `file-type`'s current
 * major versions are pure ESM, and this is a CommonJS NestJS project — pulling
 * it in means either a dynamic `import()` dance or downgrading to an old,
 * unmaintained version just for four well-documented, simple byte signatures.
 * Sniffing PDF/JPEG/PNG/HEIC by hand is genuinely easy and has zero dependency
 * risk, so that's what's used here. This intentionally checks real file
 * bytes, never the client-supplied Content-Type or filename extension.
 */

export type SniffedFileType = 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/heic';

export function sniffFileType(buffer: Buffer): SniffedFileType | null {
  if (isPdf(buffer)) return 'application/pdf';
  if (isJpeg(buffer)) return 'image/jpeg';
  if (isPng(buffer)) return 'image/png';
  if (isHeic(buffer)) return 'image/heic';
  return null;
}

function isPdf(buffer: Buffer): boolean {
  return buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF';
}

function isJpeg(buffer: Buffer): boolean {
  return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

function isPng(buffer: Buffer): boolean {
  const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return buffer.length >= 8 && buffer.subarray(0, 8).equals(pngSignature);
}

// HEIC/HEIF files are ISO base media format (like MP4): bytes 4-7 spell
// "ftyp", followed by a 4-char "brand" identifying the specific format.
const HEIC_BRANDS = ['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1'];

function isHeic(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;
  if (buffer.subarray(4, 8).toString('ascii') !== 'ftyp') return false;
  const brand = buffer.subarray(8, 12).toString('ascii');
  return HEIC_BRANDS.includes(brand);
}
