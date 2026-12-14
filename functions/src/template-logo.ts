import { HttpsError } from 'firebase-functions/v2/https';
function invalid(message: string): never {
  throw new HttpsError('invalid-argument', message);
}
export async function logoPng(logo: string): Promise<string> {
  if (!logo) return '';
  const message = 'Use un logotipo PNG, JPEG o WebP estático de hasta 1 MiB y 12 megapíxeles.';
  if (logo.length > 1400000) invalid(message);
  const match = /^data:image\/(png|jpeg|webp);base64,([a-zA-Z0-9+/]+={0,2})$/u.exec(logo);
  if (!match) invalid(message);
  const bytes = Buffer.from(match[2]!, 'base64');
  if (bytes.length > 1048576 || bytes.toString('base64') !== match[2]) invalid(message);
  const sharp = (await import('sharp')).default;
  let output: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 12000000, failOn: 'warning' });
    const info = await image.metadata();
    if (info.format !== match[1] || (info.pages ?? 1) > 1) invalid(message);
    output = await image
      .rotate()
      .resize({ width: 640, height: 320, fit: 'inside', withoutEnlargement: true })
      .png({ compressionLevel: 9 })
      .toBuffer();
  } catch {
    invalid(message);
  }
  if (output.length > 160 * 1024)
    invalid('El logotipo procesado supera 160 KiB. Reduzca la resolución.');
  return 'data:image/png;base64,' + output.toString('base64');
}
