export interface ProcessedImageResult {
  originalFile: File;
  displayBlob: Blob;
  previewUrl: string;
  width: number;
  height: number;
}

/**
 * Generates an optimized WebP/JPEG display version while preserving
 * the photograph's exact original aspect ratio and keeping the original File untouched.
 */
export async function processImageForArchive(
  file: File,
  maxDimension = 1800,
  quality = 0.86
): Promise<ProcessedImageResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Unable to read image: ${file.name}`));
      image.src = objectUrl;
    });

    const { naturalWidth: width, naturalHeight: height } = img;
    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      return {
        originalFile: file,
        displayBlob: file,
        previewUrl: objectUrl,
        width,
        height,
      };
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    const displayBlob = await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (blob) => resolve(blob ?? file),
        'image/webp',
        quality
      );
    });

    return {
      originalFile: file,
      displayBlob,
      previewUrl: objectUrl,
      width,
      height,
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
