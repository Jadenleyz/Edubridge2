import sharp from 'sharp';
import { getSchool } from './_school.js';

/** Square PNG app icon made from the school logo. */
export default async function handler(req, res) {
  const size = [180, 192, 512].includes(Number(req.query.size)) ? Number(req.query.size) : 192;
  const maskable = req.query.maskable === '1';
  try {
    const logo = (await getSchool(req))?.logo_url;
    // Only fetch logos from this project's own storage.
    if (!logo || new URL(logo).host !== new URL(process.env.VITE_SUPABASE_URL).host) throw new Error('no logo');
    const source = await fetch(logo);
    if (!source.ok) throw new Error('logo unavailable');
    const inner = Math.round(size * (maskable ? 0.7 : 0.9));
    const pad = Math.floor((size - inner) / 2);
    const png = await sharp(Buffer.from(await source.arrayBuffer()))
      .resize(inner, inner, { fit: 'contain', background: '#ffffff' })
      .flatten({ background: '#ffffff' })
      .extend({ top: pad, left: pad, bottom: size - inner - pad, right: size - inner - pad, background: '#ffffff' })
      .png()
      .toBuffer();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(png);
  } catch {
    const fallback = size === 180 ? '/apple-touch-icon.png' : maskable ? '/pwa-maskable-512x512.png' : `/pwa-${size}x${size}.png`;
    res.redirect(302, fallback);
  }
}
