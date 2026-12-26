import fs from 'node:fs';
import path from 'node:path';
import { loadConfig, ensureDirs, slugify, paths } from './config.js';
import { parseScript } from './script.js';
import { synthesizeVoiceover } from './tts.js';
import { fetchStockClips } from './footage.js';
import { buildSrt } from './captions.js';
import { assembleVideo, getDuration } from './editor.js';
import { ensureThumbnail } from './thumbnail.js';
import { uploadVideo } from './upload.js';

const args = process.argv.slice(2);
const scriptArg =
  args.find((a, i) => args[i - 1] === '--script') || args.find((a) => a.endsWith('.md'));
const noUpload = args.includes('--no-upload');

if (!scriptArg) {
  console.error('Usage: node src/run.js --script scripts/my-video.md [--no-upload]');
  process.exit(1);
}

const cfg = loadConfig();
ensureDirs();

const script = parseScript(scriptArg);
const slug = slugify(script.title);
console.log(`▶ ${script.title}`);

console.log('🎙 Generating voiceover...');
const voiceoverPath = await synthesizeVoiceover(script.body, cfg.voice, slug, cfg.speechRate);

console.log('🎬 Fetching stock footage...');
const clips = await fetchStockClips(cfg.footageQuery, cfg.clipCount, cfg.pexelsApiKey, slug);

console.log('💬 Building captions...');
const duration = await getDuration(voiceoverPath);
const srtPath = path.join(paths.output, `${slug}.srt`);
fs.writeFileSync(srtPath, buildSrt(script.body, duration));

console.log('✂️ Assembling video...');
const videoPath = await assembleVideo({
  slug,
  voiceoverPath,
  clipPaths: clips,
  srtPath,
  musicPath: cfg.musicFile,
});

console.log('🖼 Preparing thumbnail...');
const thumbnailPath = await ensureThumbnail(slug, script.title);

const meta = {
  title: script.title,
  description: script.description,
  tags: script.tags,
  videoPath,
  thumbnailPath,
  createdAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(paths.output, `${slug}.json`), JSON.stringify(meta, null, 2));

if (noUpload) {
  console.log(`✅ Done (upload skipped). Video: ${videoPath}`);
} else {
  console.log('⬆️ Uploading to YouTube...');
  const videoId = await uploadVideo({
    filePath: videoPath,
    thumbnailPath,
    title: script.title,
    description: script.description,
    tags: script.tags,
    categoryId: cfg.categoryId,
    privacyStatus: cfg.privacyStatus,
  });
  console.log(`✅ Uploaded: https://youtu.be/${videoId} (privacy: ${cfg.privacyStatus})`);
}
