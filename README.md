# youtube-automation

One self-contained JavaScript repo that runs a faceless YouTube channel end to end:

```
scripts/*.md  →  voiceover (msedge-tts)  →  stock footage (Pexels)
             →  captions (SRT)  →  edit (ffmpeg)  →  thumbnail  →  upload (YouTube Data API v3)
```

## Requirements

- Node.js ≥ 18
- **ffmpeg + ffprobe** on your PATH — <https://ffmpeg.org/download.html>
  - Windows: `winget install Gyan.FFmpeg`
  - macOS: `brew install ffmpeg`
  - Linux: `sudo apt install ffmpeg`

## Setup (one-time, ~10 minutes)

### 1. Google Cloud — create `client_secrets.json`

This is the only step only you can do:

1. Go to <https://console.cloud.google.com> and create a project.
2. **APIs & Services → Library** → enable **YouTube Data API v3**.
3. **APIs & Services → OAuth consent screen** → External, fill in app name + your email,
   and add your own Google account under **Test users**.
4. **Credentials → Create Credentials → OAuth client ID** → type **Desktop app**.
5. Download the JSON and save it here as `client_secrets.json`.

### 2. Pexels API key (free)

Get one at <https://www.pexels.com/api/> → copy `.env.example` to `.env` and paste it in.

### 3. Install + authorize

```bash
npm install
cp .env.example .env        # fill in PEXELS_API_KEY
npm run auth                # opens a URL — sign in, approve, paste the code back
```

## Usage

Create a script file (see `scripts/example.md` for the format), then:

```bash
node src/run.js --script scripts/my-video.md --no-upload   # render only, review the mp4
node src/run.js --script scripts/my-video.md               # render + upload
```

Videos land in `output/<slug>.mp4` with a matching `.srt`, `.json` metadata file, and thumbnail.

### Script format

```
TITLE: My video title
DESCRIPTION: Shown under the video on YouTube
TAGS: tag1, tag2, tag3
---
Body text. This is what the voiceover reads aloud.
```

### Channel config (`config/channel.json`)

| Key | Meaning |
|---|---|
| `voice` | Edge TTS voice, e.g. `en-US-ChristopherNeural`, `en-IN-NeerjaNeural` |
| `speechRate` | `+0%`, `+10%`, `-10%`… |
| `privacyStatus` | `private` (recommended to start), `unlisted`, or `public` |
| `categoryId` | YouTube category (28 = Science & Tech, 27 = Education, 10 = Music…) |
| `footageQuery` | Search term for Pexels stock clips |
| `clipCount` | How many clips to download and loop |
| `musicFile` | Optional background music file (mixed at low volume) |

### Thumbnails

Drop a `1280×720` PNG at `assets/thumbnails/<slug>.png` and it's used as-is.
Otherwise a simple title-card thumbnail is generated automatically.

## Testing

```bash
npm test
```

## Honest limitations

- **ffmpeg is required** — no pure-JS video encoder exists that does this well.
- **API quota**: 10,000 units/day by default; an upload costs ~1,600 units.
- **YouTube policy**: mass-produced "repetitive content" can be demonetized.
  Review scripts before uploading — that's the human-in-the-loop step.
- Set `privacyStatus: "private"` while you're testing.

## Project layout

```
src/
  run.js       pipeline entry point
  script.js    parses TITLE/DESCRIPTION/TAGS + body
  tts.js       Edge TTS voiceover
  footage.js   Pexels stock clips
  captions.js  SRT builder (word-count timed)
  editor.js    ffmpeg assembly (1080p, burned-in captions, optional music)
  thumbnail.js title-card fallback thumbnail
  upload.js    OAuth + YouTube Data API v3 upload
  auth.js      one-time OAuth authorization
```
