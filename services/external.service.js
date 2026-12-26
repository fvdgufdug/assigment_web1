import { AppError } from '../utils/appError.js';

export async function getExchangeRate({ base, to }) {
  const fromCur = String(base || '').trim().toUpperCase();
  const toCur = String(to || '').trim().toUpperCase();

  if (!fromCur || !toCur) {
    throw new AppError(400, 'Bad Request', 'Query parameters "base" and "to" are required (e.g. ?base=USD&to=EUR)');
  }

  if (!/^[A-Z]{3}$/.test(fromCur) || !/^[A-Z]{3}$/.test(toCur)) {
    throw new AppError(400, 'Bad Request', 'Currency codes must be 3-letter ISO codes (e.g. USD, EUR)');
  }

  if (fromCur === toCur) {
    return {
      base: fromCur,
      target: toCur,
      rate: 1,
      date: new Date().toISOString().slice(0, 10)
    };
  }

  const baseUrl = process.env.EXTERNAL_API_URL || 'https://api.frankfurter.dev/v1/latest';
  const url = `${baseUrl}?base=${encodeURIComponent(fromCur)}&symbols=${encodeURIComponent(toCur)}`;

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch {
    throw new AppError(502, 'Bad Gateway', 'External exchange rate API is unavailable');
  }

  if (response.status === 404) {
    throw new AppError(404, 'Not Found', `Exchange rate for ${fromCur} to ${toCur} was not found`);
  }

  if (!response.ok) {
    throw new AppError(502, 'Bad Gateway', 'External exchange rate API returned an error');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new AppError(502, 'Bad Gateway', 'External exchange rate API returned invalid data');
  }

  const rate = data.rates?.[toCur];
  if (rate === undefined) {
    throw new AppError(404, 'Not Found', `Exchange rate for ${fromCur} to ${toCur} was not found`);
  }

  return {
    base: data.base,
    target: toCur,
    rate,
    date: data.date
  };
}
