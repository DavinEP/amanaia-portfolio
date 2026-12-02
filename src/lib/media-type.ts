import { LIMITS } from "./validate.js";

export type InspectedImage = {
  contentType: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
  width?: number;
  height?: number;
};

function readU32BE(buf: Buffer, offset: number): number {
  return buf.readUInt32BE(offset);
}

function pngSize(buf: Buffer): { width: number; height: number } | undefined {
  if (buf.length < 24) return undefined;
  return { width: readU32BE(buf, 16), height: readU32BE(buf, 20) };
}

function jpegSize(buf: Buffer): { width: number; height: number } | undefined {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) return undefined;
    const marker = buf[i + 1]!;
    const size = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + size;
  }
  return undefined;
}

function webpSize(buf: Buffer): { width: number; height: number } | undefined {
  if (buf.length < 30) return undefined;
  if (buf.toString("ascii", 12, 16) === "VP8X" && buf.length >= 30) {
    const width = 1 + buf[24]! + (buf[25]! << 8) + (buf[26]! << 16);
    const height = 1 + buf[27]! + (buf[28]! << 8) + (buf[29]! << 16);
    return { width, height };
  }
  if (buf.toString("ascii", 12, 16) === "VP8 " && buf.length >= 30) {
    const width = buf.readUInt16LE(26) & 0x3fff;
    const height = buf.readUInt16LE(28) & 0x3fff;
    return { width, height };
  }
  if (buf.toString("ascii", 12, 16) === "VP8L" && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  return undefined;
}

export function inspectImage(buf: Buffer): { ok: true; value: InspectedImage } | { ok: false; message: string } {
  if (!buf || buf.length < 1) return { ok: false, message: "Berkas kosong tidak diizinkan." };
  if (buf.length > LIMITS.mediaBytes) {
    return { ok: false, message: "Ukuran maksimal 5 MB. JPEG, PNG, atau WebP." };
  }
  let kind: InspectedImage | null = null;
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    kind = { contentType: "image/jpeg", ext: "jpg", ...jpegSize(buf) };
  } else if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    kind = { contentType: "image/png", ext: "png", ...pngSize(buf) };
  } else if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    kind = { contentType: "image/webp", ext: "webp", ...webpSize(buf) };
  }
  if (!kind) {
    return { ok: false, message: "Tipe yang diizinkan: JPEG, PNG, atau WebP hingga 5 MB." };
  }
  if (
    (kind.width && kind.width > LIMITS.mediaSide) ||
    (kind.height && kind.height > LIMITS.mediaSide)
  ) {
    return { ok: false, message: "Sisi gambar maksimal 8000 piksel." };
  }
  return { ok: true, value: kind };
}

export function sanitizeFilename(name: string): string {
  const base = name.replace(/\\/g, "/").split("/").pop() || "image";
  const cleaned = base.replace(/[^\w.-]+/g, "_").slice(0, 80);
  return cleaned || "image";
}
