import fs from 'node:fs';

// Script file format:
//   TITLE: My video title
//   DESCRIPTION: Short description shown under the video
//   TAGS: tag1, tag2, tag3
//   ---
//   Body text. This is what the voiceover reads aloud.
export function parseScript(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const [head, ...rest] = raw.split(/^---\s*$/m);
  const body = rest.join('---').trim();
  const meta = {};
  for (const line of head.split('\n')) {
    const m = line.match(/^\s*(TITLE|DESCRIPTION|TAGS)\s*:\s*(.*)$/i);
    if (m) meta[m[1].toLowerCase()] = m[2].trim();
  }
  if (!meta.title) throw new Error(`Script ${filePath} is missing a TITLE: line`);
  if (!body) throw new Error(`Script ${filePath} has no body text after ---`);
  return {
    title: meta.title,
    description: meta.description || '',
    tags: (meta.tags || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    body,
  };
}
