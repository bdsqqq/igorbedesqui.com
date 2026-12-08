/** Narrow a value the test depends on; a miss fails by name instead of as a later TypeError. */
export function defined<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) {
    throw new Error(`expected ${what} to be present`);
  }
  return value;
}
