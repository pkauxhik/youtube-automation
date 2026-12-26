import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSrt, splitSentences } from '../src/captions.js';

test('splitSentences splits on punctuation', () => {
  assert.deepEqual(splitSentences('Hello world. How are you? Great!'), [
    'Hello world.',
    'How are you?',
    'Great!',
  ]);
});

test('buildSrt produces valid SRT covering the full duration', () => {
  const srt = buildSrt('Hello world. This is a test of captions.', 10);
  assert.match(srt, /00:00:00,000 -->/);
  assert.match(srt, /--> 00:00:10,000/);
  assert.match(srt, /Hello world\./);
  assert.match(srt, /1\n/);
});

test('buildSrt chunks long sentences', () => {
  const srt = buildSrt('one two three four five six seven eight nine ten eleven twelve', 12);
  const blocks = srt.trim().split('\n\n');
  assert.ok(blocks.length >= 2, `expected >=2 caption blocks, got ${blocks.length}`);
});
