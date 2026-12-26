import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { paths } from './config.js';

const exec = promisify(execFile);

export async function checkFfmpeg() {
  try {
    await exec('ffmpeg', ['-version']);
    await exec('ffprobe', ['-version']);
  } catch {
    throw new Error(
      'ffmpeg/ffprobe not found on PATH. Install ffmpeg: https://ffmpeg.org/download.html',
    );
  }
}

export async function getDuration(file) {
  const { stdout } = await exec('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    file,
  ]);
  return parseFloat(stdout.trim());
}

// Assemble: stock clips (looped/trimmed to voiceover length) + burned-in captions
// + optional background music bed. Output: 1080p H.264/AAC mp4.
export async function assembleVideo({ slug, voiceoverPath, clipPaths, srtPath, musicPath }) {
  await checkFfmpeg();
  const duration = await getDuration(voiceoverPath);
  const outPath = path.join(paths.output, `${slug}.mp4`);

  const listPath = path.join(paths.output, `${slug}-clips.txt`);
  fs.writeFileSync(
    listPath,
    clipPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'),
  );

  const sub = srtPath.replace(/\\/g, '/').replace(/:/g, '\\:');
  const vf = [
    'scale=1920:1080:force_original_aspect_ratio=decrease',
    'pad=1920:1080:(ow-iw)/2:(oh-ih)/2',
    'fps=30',
    `subtitles='${sub}':force_style='FontSize=22,PrimaryColour=&HFFFFFF,OutlineColour=&H80000000,BorderStyle=1,Outline=2,Shadow=1,Alignment=2,MarginV=48'`,
  ].join(',');

  const hasMusic = Boolean(musicPath && fs.existsSync(musicPath));
  const args = [
    '-y',
    '-stream_loop',
    '-1',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    listPath,
    '-i',
    voiceoverPath,
  ];
  if (hasMusic) args.push('-stream_loop', '-1', '-i', musicPath);

  const audioFilter = hasMusic
    ? '[2:a]volume=0.15[mus];[1:a][mus]amix=inputs=2:duration=first:dropout_transition=0[aout]'
    : '[1:a]aresample=async=1[aout]';

  args.push(
    '-filter_complex',
    `[0:v]${vf}[vout];${audioFilter}`,
    '-map',
    '[vout]',
    '-map',
    '[aout]',
    '-t',
    String(duration),
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-movflags',
    '+faststart',
    outPath,
  );
  await exec('ffmpeg', args);
  return outPath;
}
