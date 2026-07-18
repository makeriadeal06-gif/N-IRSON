import { useContext } from 'react';
import { QueryContext } from '../contexts/QueryContext';

export function useQuery() {
  const context = useContext(QueryContext);
  if (context === undefined) {
    throw new Error('useQuery must be used within a QueryProvider');
  }
  return context;
}
