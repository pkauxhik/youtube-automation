import fs from 'node:fs';
import path from 'node:path';
import { paths } from './config.js';

// Download landscape stock clips from Pexels for the video background.
export async function fetchStockClips(query, count, apiKey, slug) {
  if (!apiKey) throw new Error('PEXELS_API_KEY is not set in .env');
  const url = `https://api.pexels.com/videos/search?query=${encodeURIComponent(
    query,
  )}&per_page=${count * 2}&orientation=landscape`;
  const res = await fetch(url, { headers: { Authorization: apiKey } });
  if (!res.ok) throw new Error(`Pexels API error ${res.status}: ${await res.text()}`);
  const data = await res.json();

  const links = [];
  for (const video of data.videos || []) {
    const file = (video.video_files || []).find((f) => f.link && f.width >= 1280);
    if (file) links.push(file.link);
    if (links.length >= count) break;
  }
  if (!links.length) throw new Error(`No stock clips found for "${query}"`);

  const dir = path.join(paths.clips, slug);
  fs.mkdirSync(dir, { recursive: true });
  const saved = [];
  for (let i = 0; i < links.length; i++) {
    const dest = path.join(dir, `clip-${String(i + 1).padStart(2, '0')}.mp4`);
    const r = await fetch(links[i]);
    if (!r.ok) continue;
    fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
    saved.push(dest);
  }
  return saved;
}
