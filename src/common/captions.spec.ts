import type { Timing } from '../content/content.schemas.js';
import { toWebVtt } from './captions.js';

const timing: Timing = {
  duration: 75.4,
  sections: [],
  beats: [],
  lines: [
    { start: 0.5, end: 3.5, role: '甲', text: '今天咱们练一段贯口。' },
    { start: 3.5, end: 5.5, role: '乙', text: '练哪段？' },
    { start: 9, end: 75.4, role: '甲', text: 'a <b> & c' },
  ],
};

describe('toWebVtt', () => {
  it('writes the header, one cue per line and a blank line between cues', () => {
    expect(toWebVtt(timing)).toBe(
      [
        'WEBVTT',
        '',
        '00:00:00.500 --> 00:00:03.500',
        '<v 甲>今天咱们练一段贯口。',
        '',
        '00:00:03.500 --> 00:00:05.500',
        '<v 乙>练哪段？',
        '',
        '00:00:09.000 --> 00:01:15.400',
        '<v 甲>a &lt;b&gt; &amp; c',
        '',
      ].join('\n'),
    );
  });

  it('starts with the WebVTT signature on its own line', () => {
    expect(toWebVtt(timing).startsWith('WEBVTT\n')).toBe(true);
  });
});
