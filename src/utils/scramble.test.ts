import { scrambleFrame } from './scramble';

describe('scrambleFrame', () => {
  const text = '02 // ON TOUR';

  test('progress 1 returns the real text', () => {
    expect(scrambleFrame(text, 1)).toBe(text);
  });

  test('progress 0 keeps length, spaces and punctuation but scrambles letters and digits', () => {
    const frame = scrambleFrame(text, 0, () => 0); // always the first glyph, 'A'
    expect(frame).toHaveLength(text.length);
    expect(frame).toBe('AA // AA AAAA');
  });

  test('reveals left to right', () => {
    const frame = scrambleFrame('ABCD', 0.5, () => 0.99);
    expect(frame.slice(0, 2)).toBe('AB');
    expect(frame.slice(2)).not.toBe('CD');
  });

  test('clamps progress outside 0..1', () => {
    expect(scrambleFrame('MARS', 2)).toBe('MARS');
    expect(scrambleFrame('MARS', -1, () => 0)).toBe('AAAA');
  });
});
