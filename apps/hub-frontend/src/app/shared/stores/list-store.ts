import { computed, signal } from '@angular/core';

export function createListStore<T extends { _id?: string; id?: string }>() {
  const items = signal<T[]>([]);
  const loading = signal(false);
  const error = signal<string | null>(null);
  const count = computed(() => items().length);

  const getId = (item: T) => item._id ?? item.id;

  return {
    items,
    loading,
    error,
    count,
    setItems: (next: T[]) => items.set(next),
    upsert: (item: T) => items.update(list => {
      const id = getId(item);
      const idx = list.findIndex(i => getId(i) === id);
      if (idx === -1) return [item, ...list];
      const copy = [...list]; copy[idx] = item; return copy;
    }),
    remove: (id: string) => items.update(list => list.filter(i => getId(i) !== id)),
    setLoading: (v: boolean) => loading.set(v),
    setError: (v: string | null) => error.set(v)
  };
}
