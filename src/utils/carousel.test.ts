import { middleCopyIndex } from './carousel';

describe('middleCopyIndex (looping carousel drawn as three copies of the list)', () => {
  const n = 6;
  test('a tile in the first copy maps to the same member in the middle copy', () => {
    expect(middleCopyIndex(5, n)).toBe(11); // Dom, left of the middle Hayk
    expect(middleCopyIndex(0, n)).toBe(6);
  });
  test('a tile in the last copy maps back to the middle copy', () => {
    expect(middleCopyIndex(12, n)).toBe(6); // Hayk again, right of the middle Dom
    expect(middleCopyIndex(17, n)).toBe(11);
  });
  test('middle-copy tiles stay put', () => {
    expect(middleCopyIndex(6, n)).toBe(6);
    expect(middleCopyIndex(9, n)).toBe(9);
  });
});
