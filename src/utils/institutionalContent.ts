import { useState, useEffect } from 'react';
import { InstitutionalContentService } from '../services/domainServices';
import type { InstitutionalContentType } from '../entities';

let globalCache: Record<string, string> | null = null;
let globalPromise: Promise<void> | null = null;

async function loadContent() {
  try {
    const items = await InstitutionalContentService.list();
    const map: Record<string, string> = {};
    for (const item of items) {
      if (item.url) map[item.type] = item.url;
    }
    globalCache = map;
  } catch {
    globalCache = {};
  }
}

export function useInstitutionalContent(): Record<string, string> {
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
