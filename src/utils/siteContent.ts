import { useState, useEffect } from 'react';
import { SiteContentService } from '../services/domainServices';

let globalCache: Record<string, string> | null = null;
let globalPromise: Promise<void> | null = null;

async function loadContent() {
  try {
    const items = await SiteContentService.list();
    const map: Record<string, string> = {};
    for (const item of items) {
      map[item.type] = item.value;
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
