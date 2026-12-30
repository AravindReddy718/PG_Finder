import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'pg_finder_compare_ids';
export const MAX_COMPARE_ITEMS = 4;

const readStoredIds = () => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((id) => typeof id === 'string' && id.trim().length > 0))].slice(
      0,
      MAX_COMPARE_ITEMS
    );
  } catch {
    return [];
  }
};

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const [compareIds, setCompareIds] = useState(readStoredIds);
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds]);

  const isSelected = useCallback((id) => compareIds.includes(id), [compareIds]);

  const toggleCompare = useCallback((id) => {
    if (!id) return;
    setCompareNotice('');
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_COMPARE_ITEMS) {
        setCompareNotice(
          `You can compare up to ${MAX_COMPARE_ITEMS} PGs at a time. Remove one before adding another.`
        );
        return prev;
      }
      return [...prev, id];
    });
  }, []);

  const removeFromCompare = useCallback((id) => {
    setCompareNotice('');
    setCompareIds((prev) => prev.filter((item) => item !== id));
  }, []);

  const syncValidIds = useCallback((validIds) => {
    const validSet = new Set(validIds);
    setCompareIds((prev) => {
      const next = prev.filter((id) => validSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareNotice('');
    setCompareIds([]);
  }, []);

  const dismissNotice = useCallback(() => setCompareNotice(''), []);

  const value = useMemo(
    () => ({
      compareIds,
      compareCount: compareIds.length,
      maxCompare: MAX_COMPARE_ITEMS,
      compareNotice,
      isSelected,
      toggleCompare,
      removeFromCompare,
      syncValidIds,
      clearCompare,
      dismissNotice,
    }),
    [
      compareIds,
      compareNotice,
      isSelected,
      toggleCompare,
      removeFromCompare,
      syncValidIds,
      clearCompare,
      dismissNotice,
    ]
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used within a CompareProvider.');
  }
  return ctx;
}
