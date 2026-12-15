import { useEffect, useState } from 'react';

export type AppLang = 'tr' | 'en';

export const LANG_STORAGE_KEY = 'k3d_lang';

const listeners = new Set<(lang: AppLang) => void>();

export function normalizeAppLang(raw: string | null | undefined): AppLang {
  return raw === 'en' ? 'en' : 'tr';
}

export function getAppLang(): AppLang {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
      const norm = normalizeAppLang(raw);
      if (raw && raw !== norm) {
        window.localStorage.setItem(LANG_STORAGE_KEY, norm);
      }
      return norm;
    }
  } catch {
    // ignore storage errors
  }
  return 'tr';
}

export function setAppLang(lang: AppLang): AppLang {
  const next = normalizeAppLang(lang);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
      document.title = next === 'en' ? 'From the Ashes 5139' : 'Küllerden 5139';
    }
  } catch {
    // ignore
  }
  listeners.forEach((fn) => {
    try {
      fn(next);
    } catch {
      // ignore listener errors
    }
  });
  return next;
}

export function subscribeAppLang(fn: (lang: AppLang) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useAppLang(): [AppLang, (lang: AppLang) => void] {
  const [lang, setLang] = useState<AppLang>(() => getAppLang());

  useEffect(() => {
    setLang(getAppLang());
    const unsub = subscribeAppLang((next) => setLang(next));
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === LANG_STORAGE_KEY) {
        setLang(normalizeAppLang(ev.newValue));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      unsub();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return [lang, setAppLang];
}

export function tx(trText: string, enText: string, lang: AppLang = getAppLang()): string {
  return lang === 'en' ? enText : trText;
}

export function getSpeechLang(lang: AppLang = getAppLang()): string {
  return lang === 'en' ? 'en-US' : 'tr-TR';
}
