export const CURRENCIES = ['KZT', 'USD', 'EUR'];

export function validateExpense(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object' };
  }

  const { amount, currency, category, date, note, isRecurring } = body;

  if (amount === undefined) return { error: 'Field "amount" is required' };
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return { error: 'Field "amount" must be a number' };
  }
  if (amount <= 0) return { error: 'Field "amount" must be greater than 0' };

  if (currency === undefined) return { error: 'Field "currency" is required' };
  if (typeof currency !== 'string' || !CURRENCIES.includes(currency)) {
    return { error: `Field "currency" must be one of: ${CURRENCIES.join(', ')}` };
  }

  if (category === undefined) return { error: 'Field "category" is required' };
  if (typeof category !== 'string' || category.trim() === '') {
    return { error: 'Field "category" must be a non-empty string' };
  }

  if (date === undefined) return { error: 'Field "date" is required' };
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Field "date" must be a valid date in YYYY-MM-DD format' };
  }
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return { error: 'Field "date" must be a valid calendar date in YYYY-MM-DD format' };
  }

  if (note !== undefined && typeof note !== 'string') {
    return { error: 'Field "note" must be a string' };
  }

  if (isRecurring !== undefined && typeof isRecurring !== 'boolean') {
    return { error: 'Field "isRecurring" must be a boolean' };
  }

  return {
    value: {
      amount,
      currency,
      category: category.trim().toLowerCase(),
      date,
      note: note ? note.trim() : '',
      isRecurring: isRecurring === true
    }
  };
}
