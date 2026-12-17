'use client';
import { useSyncExternalStore } from 'react';
const key = 'souqak-language';
const event = 'souqak-language-change';
function subscribe(fn: () => void) {
  window.addEventListener(event, fn);
  window.addEventListener('storage', fn);
  return () => { window.removeEventListener(event, fn); window.removeEventListener('storage', fn); };
}
function snapshot(): 'ar' | 'en' { return localStorage.getItem(key) === 'en' ? 'en' : 'ar'; }
function serverSnapshot(): 'ar' | 'en' { return 'ar'; }
export function useLanguage() {
  const lang = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return { lang, t: (ar: string, en: string) => lang === 'en' ? en : ar,
    setLanguage: (value: 'ar' | 'en') => { localStorage.setItem(key, value); window.dispatchEvent(new Event(event)); } };
}
