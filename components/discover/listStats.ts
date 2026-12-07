/**
 * Recycling counters for the Discover list (shown in the Filters sheet).
 *
 * Each list cell reports when it is created, destroyed, and when it is reused
 * to show a different row. FlashList keeps reusing a small pool of cells, so
 * "created" stays flat and "recycled" climbs. FlatList creates fresh cells as
 * you scroll, so "created" keeps climbing and "recycled" stays at 0.
 *
 * Plain mutable module state on purpose: updating React state from every
 * cell would slow down the very thing we're measuring.
 */
import { useEffect, useRef, useState } from 'react';

export const listStats = { created: 0, live: 0, recycled: 0 };
let nextCellId = 1;

export function resetListStats() {
  listStats.created = 0;
  listStats.live = 0;
  listStats.recycled = 0;
  nextCellId = 1;
}

/** Call at the top of every list cell. Returns the cell's permanent id. */
export function useCellTracking(contentKey: string) {
  const [id] = useState(() => nextCellId++);
  const firstContent = useRef(true);

  useEffect(() => {
    listStats.created++;
    listStats.live++;
    return () => {
      listStats.live--;
    };
  }, []);

  useEffect(() => {
    if (firstContent.current) {
      firstContent.current = false;
      return;
    }
    // Same component instance, new row → this cell was recycled.
    listStats.recycled++;
  }, [contentKey]);

  return id;
}
