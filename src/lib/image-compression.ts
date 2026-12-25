const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

interface CompressOptions {
  maxDimension: number;
  maxDataUrlLength: number;
  initialQuality?: number;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Berkas gambar tidak dapat dibaca."));
    };
    img.src = objectUrl;
  });
}

function encodeCanvas(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp;base64,")) return webp;
  return canvas.toDataURL("image/jpeg", quality);
}

/**
 * Resizes and compresses a PNG/JPG/WebP file client-side into a compact base64 data URL
 * so images save reliably even when Firebase Storage is not provisioned.
 */
export async function compressImageToDataUrl(file: File, options: CompressOptions): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Format gambar harus PNG, JPG, atau WebP.");
  }

  const img = await loadImage(file);
  const longestSide = Math.max(img.naturalWidth, img.naturalHeight, 1);
  let scale = Math.min(1, options.maxDimension / longestSide);
  let quality = options.initialQuality ?? 0.8;

  for (let attempt = 0; attempt < 6; attempt++) {
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar.");
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = encodeCanvas(canvas, quality);
    if (dataUrl.length <= options.maxDataUrlLength) {
      return dataUrl;
    }

    if (quality > 0.52) {
      quality = Math.max(0.5, quality - 0.1);
    } else {
      scale *= 0.8;
    }
  }

  throw new Error("Gambar terlalu besar setelah dikompresi. Gunakan gambar lebih kecil.");
}
