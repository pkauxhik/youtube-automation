// Split text into timed SRT captions, distributed by word count across the audio duration.

export function splitSentences(text) {
  const flat = text.replace(/\s+/g, ' ').trim();
  const matches = flat.match(/[^.!?]+[.!?]+["']?\s*|[^.!?]+$/g) || [flat];
  return matches.map((s) => s.trim()).filter(Boolean);
}

export function buildSrt(text, durationSec, maxWordsPerCaption = 8) {
  const sentences = splitSentences(text);
  const chunks = [];
  for (const s of sentences) {
    const words = s.split(' ');
    for (let i = 0; i < words.length; i += maxWordsPerCaption) {
      chunks.push(words.slice(i, i + maxWordsPerCaption).join(' '));
    }
  }
  const totalWords = chunks.reduce((n, c) => n + c.split(' ').length, 0) || 1;
  let t = 0;
  const lines = [];
  chunks.forEach((chunk, i) => {
    const dur = (chunk.split(' ').length / totalWords) * durationSec;
    const start = t;
    const end = Math.min(t + dur, durationSec);
    lines.push(`${i + 1}\n${srtTime(start)} --> ${srtTime(end)}\n${chunk}\n`);
    t = end;
  });
  return lines.join('\n');
}

function srtTime(sec) {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = ms % 1000;
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(h)}:${p(m)}:${p(s)},${p(milli, 3)}`;
}
