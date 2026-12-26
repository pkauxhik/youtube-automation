import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env') });

export const ROOT = root;

export function loadConfig() {
  const cfgPath = path.join(root, 'config', 'channel.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    ...cfg,
    pexelsApiKey: process.env.PEXELS_API_KEY || '',
    clientSecretsPath: process.env.CLIENT_SECRETS_PATH
      ? path.resolve(root, process.env.CLIENT_SECRETS_PATH)
      : path.join(root, 'client_secrets.json'),
    tokenPath: process.env.TOKEN_PATH
      ? path.resolve(root, process.env.TOKEN_PATH)
      : path.join(root, 'token.json'),
  };
}

export const paths = {
  scripts: path.join(root, 'scripts'),
  assets: path.join(root, 'assets'),
  clips: path.join(root, 'assets', 'clips'),
  audio: path.join(root, 'assets', 'audio'),
  thumbnails: path.join(root, 'assets', 'thumbnails'),
  output: path.join(root, 'output'),
};

export function ensureDirs() {
  for (const d of Object.values(paths)) fs.mkdirSync(d, { recursive: true });
}

export function slugify(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'video'
  );
}
