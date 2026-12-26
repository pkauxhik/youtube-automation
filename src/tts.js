import fs from 'node:fs';
import path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { paths } from './config.js';

// Free neural voiceover via Microsoft Edge TTS (no API key needed).
// msedge-tts writes "audio.mp3" into the given directory; we rename it to the slug.
export async function synthesizeVoiceover(text, voice, slug, rate = '+0%') {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioFilePath } = await tts.toFile(paths.audio, text, { rate });
  const dest = path.join(paths.audio, `${slug}.mp3`);
  if (path.resolve(audioFilePath) !== path.resolve(dest)) {
    fs.renameSync(audioFilePath, dest);
  }
  return dest;
}
