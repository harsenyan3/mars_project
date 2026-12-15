/**
 * The phone member carousel loops by drawing the list three times in a row and keeping the
 * view in the middle copy. Given a tile's index in that 3× list, returns the index of the
 * same member in the middle copy, which is where the strip jumps once a swipe settles.
 */
export function middleCopyIndex(index: number, count: number): number {
  return count + (((index % count) + count) % count);
}
