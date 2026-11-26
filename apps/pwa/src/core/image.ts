/** Scales a photo so its longer side is at most `maxDimension` and encodes it
 * as JPEG — the same 1600 px / 0.8 the iPhone uses for selfies. */
export async function toJpeg(file: File, maxDimension = 1600, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const longer = Math.max(bitmap.width, bitmap.height);
  const factor = longer > maxDimension ? maxDimension / longer : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * factor);
  canvas.height = Math.round(bitmap.height * factor);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the photo'))), 'image/jpeg', quality);
  });
}
