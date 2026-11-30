import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'maison-conversion-history';

function readHistory() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function useConversionHistory() {
  const [history, setHistory] = useState(readHistory);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const addConversion = useCallback((conversion) => {
    setHistory((items) => [conversion, ...items].slice(0, 50));
  }, []);

  const deleteConversions = useCallback((ids) => {
    const idsToDelete = new Set(ids);
    setHistory((items) => items.filter((item) => !idsToDelete.has(item.id)));
  }, []);

  const clearHistory = useCallback(() => setHistory([]), []);

  return { history, addConversion, deleteConversions, clearHistory };
}
