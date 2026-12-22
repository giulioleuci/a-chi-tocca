import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import type { AppState } from "../domain/types";
import { createSampleState, emptyState } from "../sample";
import { appStateSchema } from "../schemas";

const STORAGE_KEY = "achitocca.state.v1";

let state: AppState = emptyState();
let ready = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function load() {
  let raw: string | null = null;
  try {
    raw = await AsyncStorage.getItem(STORAGE_KEY);
    state = raw ? appStateSchema.parse(JSON.parse(raw)) : createSampleState(Date.now());
  } catch {
    // The next change overwrites the saved data: keep a copy of what could not be read.
    if (raw) await AsyncStorage.setItem(`${STORAGE_KEY}.broken`, raw).catch(() => {});
    state = createSampleState(Date.now());
  }
  ready = true;
  notify();
}
void load();

export function getState(): AppState {
  return state;
}

/** Replaces the data, tells the screens, and saves it on the phone. */
export function commit(next: AppState) {
  state = next;
  notify();
  // Written at once: a call saved a moment before the app closes must not be lost.
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
}

/** Everything the app keeps on the phone; screens re-render when it changes. */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** One plain value from the data (a string, number or boolean): the screen re-renders only when it changes. */
export function useSelected<T extends string | number | boolean | null>(select: (state: AppState) => T): T {
  const read = () => select(state);
  return useSyncExternalStore(subscribe, read, read);
}

/** False for the few milliseconds the saved data takes to load. */
export function useStoreReady(): boolean {
  return useSyncExternalStore(subscribe, () => ready, () => ready);
}

/** The data as it is now, to put back with `restore` when the person taps Undo. */
export function snapshot(): AppState {
  return state;
}

export function restore(previous: AppState) {
  commit(previous);
}
