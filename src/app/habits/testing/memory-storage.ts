export interface MemoryStorage extends Storage {
  shouldFailReads: boolean;
  shouldFailWrites: boolean;
}

/** A complete in-memory Storage for tests; it can be told to fail reads or writes. */
export function createMemoryStorage(): MemoryStorage {
  const items = new Map<string, string>();
  return {
    shouldFailReads: false,
    shouldFailWrites: false,
    get length(): number {
      return items.size;
    },
    key(index: number): string | null {
      return Array.from(items.keys())[index] ?? null;
    },
    getItem(key: string): string | null {
      if (this.shouldFailReads) {
        throw new Error('read failed');
      }
      return items.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      if (this.shouldFailWrites) {
        throw new Error('write failed');
      }
      items.set(key, value);
    },
    removeItem(key: string): void {
      items.delete(key);
    },
    clear(): void {
      items.clear();
    },
  };
}
