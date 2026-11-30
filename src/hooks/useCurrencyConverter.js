import { useCallback, useEffect, useState } from 'react';

export default function useCurrencyConverter(initialFrom = 'USD', initialTo = 'EUR') {
  const [amount, setAmount] = useState('100');
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [rate, setRate] = useState(null);
  const [rateDate, setRateDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const fetchRate = async () => {
      setLoading(true);
      setError('');
      setRate(null);
      setRateDate('');
      try {
        if (from === to) {
          setRate(1);
          setRateDate(new Date().toISOString().slice(0, 10));
          return;
        }
        const response = await fetch(
          'https://open.er-api.com/v6/latest/USD',
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error('The exchange rate service is unavailable. Please try again.');
        const data = await response.json();
        if (data.result !== 'success' || !data.rates) {
          throw new Error('The latest exchange rates are not available.');
        }
        const fromRate = data.rates[from];
        const toRate = data.rates[to];
        if (typeof fromRate !== 'number' || typeof toRate !== 'number'
          || !Number.isFinite(fromRate) || !Number.isFinite(toRate) || fromRate <= 0) {
          throw new Error(`A rate for ${from} to ${to} is not available.`);
        }
        const nextRate = toRate / fromRate;
        setRate(nextRate);
        const updateDate = new Date(data.time_last_update_utc);
        setRateDate(Number.isFinite(updateDate.getTime())
          ? updateDate.toISOString().slice(0, 10)
          : '');
      } catch (fetchError) {
        if (fetchError.name !== 'AbortError') {
          setError(fetchError.message || 'Could not load the latest exchange rate.');
          setRate(null);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchRate();
    return () => controller.abort();
  }, [from, to, refreshKey]);

  const swapCurrencies = useCallback(() => {
    setFrom(to);
    setTo(from);
  }, [from, to]);

  const refreshRate = useCallback(() => setRefreshKey((key) => key + 1), []);

  const numericAmount = Number(amount);
  const convertedAmount = rate !== null && Number.isFinite(numericAmount)
    ? numericAmount * rate
    : null;

  return {
    amount,
    setAmount,
    from,
    setFrom,
    to,
    setTo,
    rate,
    rateDate,
    loading,
    error,
    convertedAmount,
    swapCurrencies,
    refreshRate,
  };
}
