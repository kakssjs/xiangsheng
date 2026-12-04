// npm run media:sample: creates the placeholder video and poster used by the sample lesson
// (content/courses/shuo-basics/lessons/01-baocaiming). Needs ffmpeg on PATH.
// Media is git-ignored, so run this once after cloning.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(process.cwd(), 'media', 'lessons', 'shuo-basics');
const video = join(dir, 'baocaiming-sample.mp4');
const poster = join(dir, 'baocaiming-sample.jpg');
mkdirSync(dir, { recursive: true });

// 40 s test pattern (it shows a running timer, handy for checking script sync) with silent audio.
ffmpeg([
  '-f',
  'lavfi',
  '-i',
  'testsrc2=size=1280x720:rate=30:duration=40',
  '-f',
  'lavfi',
  '-i',
  'anullsrc=channel_layout=stereo:sample_rate=48000',
  '-t',
  '40',
  '-shortest',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  '28',
  '-pix_fmt',
  'yuv420p',
  '-c:a',
  'aac',
  '-b:a',
  '64k',
  '-movflags',
  '+faststart',
  video,
]);
ffmpeg(['-ss', '2', '-i', video, '-frames:v', '1', '-q:v', '3', poster]);
console.log(`Wrote ${video}\nWrote ${poster}`);

function ffmpeg(args: string[]): void {
  const result = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-loglevel', 'error', '-y', ...args],
    {
      stdio: 'inherit',
    },
  );
  if (result.error) {
    throw new Error(
      `Could not run ffmpeg (is it installed and on PATH?): ${result.error.message}`,
    );
  }
  if (result.status !== 0)
    throw new Error(`ffmpeg exited with code ${result.status}`);
}
