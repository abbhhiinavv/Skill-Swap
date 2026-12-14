import { createInitialState } from './seed';
import type { AppState } from './types';

const STORAGE_KEY = 'skillswap_app_state_v1';
const THEME_KEY = 'skillswap_theme_v2';

export function loadState(now = Date.now()): AppState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialState(now);
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState(now);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as AppState;
    if (
      !parsed ||
      parsed.version !== 1 ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.bookings) ||
      !Array.isArray(parsed.ledger)
    ) {
      const reset = createInitialState(now);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reset));
      return reset;
    }
    return parsed;
  } catch {
    return createInitialState(now);
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted private browsing modes
  }
}

export function resetDemoState(now = Date.now()): AppState {
  const initial = createInitialState(now);
  saveState(initial);
  return initial;
}

export function loadThemePreference(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.localStorage) return 'dark';
  const stored = window.localStorage.getItem(THEME_KEY);
  return stored === 'light' ? 'light' : 'dark';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
