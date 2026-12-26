import fs from 'node:fs';
import readline from 'node:readline';
import { google } from 'googleapis';
import { loadConfig } from './config.js';

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.force-ssl',
];

export function getOAuthClient() {
  const cfg = loadConfig();
  if (!fs.existsSync(cfg.clientSecretsPath)) {
    throw new Error(
      `client_secrets.json not found at ${cfg.clientSecretsPath}. ` +
        'Create it in Google Cloud Console (see README).',
    );
  }
  const secrets = JSON.parse(fs.readFileSync(cfg.clientSecretsPath, 'utf8'));
  const creds = secrets.installed || secrets.web;
  const client = new google.auth.OAuth2(
    creds.client_id,
    creds.client_secret,
    creds.redirect_uris[0],
  );
  if (fs.existsSync(cfg.tokenPath)) {
    client.setCredentials(JSON.parse(fs.readFileSync(cfg.tokenPath, 'utf8')));
  }
  return { client, cfg };
}

export async function authorize() {
  const { client, cfg } = getOAuthClient();
  if (fs.existsSync(cfg.tokenPath)) {
    console.log('Already authorized (token.json exists). Delete it to re-auth.');
    return;
  }
  const url = client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
  });
  console.log('\n1. Open this URL in your browser:\n', url);
  console.log('\n2. Sign in, approve, then paste the authorization code here:');
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const code = await new Promise((res) => rl.question('> ', res));
  rl.close();
  const { tokens } = await client.getToken(code.trim());
  client.setCredentials(tokens);
  fs.writeFileSync(cfg.tokenPath, JSON.stringify(tokens, null, 2));
  console.log('Authorized. token.json saved.');
}

export async function uploadVideo({
  filePath,
  thumbnailPath,
  title,
  description,
  tags,
  categoryId,
  privacyStatus,
}) {
  const { client } = getOAuthClient();
  const youtube = google.youtube({ version: 'v3', auth: client });
  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: { title, description, tags, categoryId },
      status: { privacyStatus, selfDeclaredMadeForKids: false },
    },
    media: { body: fs.createReadStream(filePath) },
  });
  const videoId = res.data.id;
  if (thumbnailPath && fs.existsSync(thumbnailPath)) {
    await youtube.thumbnails.set({
      videoId,
      media: { body: fs.createReadStream(thumbnailPath) },
    });
  }
  return videoId;
}
