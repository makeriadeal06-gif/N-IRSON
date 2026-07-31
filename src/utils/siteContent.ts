import { useState, useEffect } from 'react';
import { SiteContentService } from '../services/domainServices';

let globalCache: Record<string, string> | null = null;
let globalPromise: Promise<void> | null = null;

async function loadContent() {
  try {
    const items = await SiteContentService.list();
    const map: Record<string, string> = {};
    for (const item of items) {
      // Store the original key
      map[item.type] = item.value;
      // Compatibility: also store snake_case and camelCase variants
      const toSnake = (s: string) => s.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, l) => l.toUpperCase());
      const snake = toSnake(item.type);
      const camel = toCamel(item.type);
        if (snake !== item.type && !(snake in map)) map[snake] = item.value;
        if (camel !== item.type && !(camel in map)) map[camel] = item.value;
    }
    globalCache = map;
  } catch {
    globalCache = {};
  }
}

export function useSiteContent(): Record<string, string> {
  const [content, setContent] = useState<Record<string, string>>(globalCache || {});

  useEffect(() => {
    if (globalCache) {
      setContent(globalCache);
      return;
    }
    if (!globalPromise) {
      globalPromise = loadContent();
    }
    globalPromise.then(() => {
      if (globalCache) setContent(globalCache);
    });
  }, []);

  return content;
}
