import { createContext, useState, ReactNode, useCallback } from 'react';

interface QueryContextType {
  cache: Record<string, any>;
  setQueryData: (key: string, data: any) => void;
  getQueryData: <T = any>(key: string) => T | undefined;
  invalidateQuery: (key: string) => void;
}

export const QueryContext = createContext<QueryContextType | undefined>(undefined);

export function QueryProvider({ children }: { children: ReactNode }) {
  const [cache, setCache] = useState<Record<string, any>>({});

  const setQueryData = useCallback((key: string, data: any) => {
    setCache(prev => ({
      ...prev,
      [key]: {
        data,
        updatedAt: Date.now()
      }
    }));
  }, []);

  const getQueryData = useCallback(<T = any,>(key: string): T | undefined => {
    return cache[key]?.data as T | undefined;
  }, [cache]);

  const invalidateQuery = useCallback((key: string) => {
    setCache(prev => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }, []);

  return (
    <QueryContext.Provider value={{ cache, setQueryData, getQueryData, invalidateQuery }}>
      {children}
    </QueryContext.Provider>
  );
}
