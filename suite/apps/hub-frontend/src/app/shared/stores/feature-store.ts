import { computed, signal } from '@angular/core';

export type AsyncState<T> = {
  loading: boolean;
  error: string | null;
  data: T | null;
};

export function createAsyncState<T>(initial: T | null = null) {
  const state = signal<AsyncState<T>>({ loading: false, error: null, data: initial });
  return {
    state,
    loading: computed(() => state().loading),
    error: computed(() => state().error),
    data: computed(() => state().data),
    setLoading: () => state.update(s => ({ ...s, loading: true, error: null })),
    setData: (data: T) => state.set({ loading: false, error: null, data }),
    setError: (error: string) => state.update(s => ({ ...s, loading: false, error }))
  };
}
