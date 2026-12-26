export const CURRENCIES = ['KZT', 'USD', 'EUR'];
const ALLOWED_FIELDS = ['amount', 'currency', 'categoryId', 'category', 'date', 'note', 'isRecurring'];
const MAX_AMOUNT = 100000000;
const MAX_NOTE_LENGTH = 200;

function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateFields(body, { partial }) {
  const details = [];

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return {
      details: [{ field: 'body', message: 'Request body must be a JSON object' }]
    };
  }

  if ('id' in body) {
    details.push({ field: 'id', message: 'Field "id" is protected and cannot be set or modified' });
  }

  const submittedKeys = Object.keys(body).filter((key) => key !== 'id');
  if (partial && submittedKeys.length === 0) {
    details.push({ field: 'body', message: 'At least one field must be provided for partial update' });
  }

  for (const key of submittedKeys) {
    if (!ALLOWED_FIELDS.includes(key)) {
      details.push({ field: key, message: `Unknown field "${key}" is not allowed` });
    }
  }

  const cleaned = {};

  if (!partial || 'amount' in body) {
    const { amount } = body;
    if (amount === undefined) {
      details.push({ field: 'amount', message: 'Amount is required' });
    } else if (typeof amount !== 'number' || !Number.isFinite(amount)) {
      details.push({ field: 'amount', message: 'Amount must be a finite number' });
    } else if (amount <= 0) {
      details.push({ field: 'amount', message: 'Amount must be greater than zero' });
    } else if (amount > MAX_AMOUNT) {
      details.push({ field: 'amount', message: `Amount must not exceed ${MAX_AMOUNT}` });
    } else {
      cleaned.amount = Number(amount.toFixed(2));
    }
  }

  if (!partial || 'currency' in body) {
    const { currency } = body;
    if (currency === undefined) {
      details.push({ field: 'currency', message: 'Currency is required' });
    } else if (typeof currency !== 'string' || !CURRENCIES.includes(currency.trim().toUpperCase())) {
      details.push({ field: 'currency', message: `Currency must be one of: ${CURRENCIES.join(', ')}` });
    } else {
      cleaned.currency = currency.trim().toUpperCase();
    }
  }

  const hasCategoryId = 'categoryId' in body;
  const hasCategory = 'category' in body;

  if (!partial && !hasCategoryId && !hasCategory) {
    details.push({ field: 'categoryId', message: 'Category is required' });
  }

  if (hasCategoryId) {
    const { categoryId } = body;
    if (typeof categoryId !== 'number' || !Number.isInteger(categoryId) || categoryId < 1) {
      details.push({ field: 'categoryId', message: 'categoryId must be a positive integer' });
    } else {
      cleaned.categoryId = categoryId;
    }
  } else if (hasCategory) {
    const { category } = body;
    if (typeof category !== 'string' || category.trim() === '') {
      details.push({ field: 'category', message: 'Category must be a non-empty string' });
    } else {
      cleaned.category = category.trim().toLowerCase();
    }
  }

  if (!partial || 'date' in body) {
    const { date } = body;
    if (date === undefined) {
      details.push({ field: 'date', message: 'Date is required' });
    } else if (!isValidDateString(date)) {
      details.push({ field: 'date', message: 'Date must be a valid calendar date in YYYY-MM-DD format' });
    } else {
      cleaned.date = date;
    }
  }

  if ('note' in body) {
    const { note } = body;
    if (typeof note !== 'string') {
      details.push({ field: 'note', message: 'Note must be a string' });
    } else if (note.trim().length > MAX_NOTE_LENGTH) {
      details.push({ field: 'note', message: `Note must be at most ${MAX_NOTE_LENGTH} characters` });
    } else {
      cleaned.note = note.trim();
    }
  } else if (!partial) {
    cleaned.note = '';
  }

  if ('isRecurring' in body) {
    const { isRecurring } = body;
    if (typeof isRecurring !== 'boolean') {
      details.push({ field: 'isRecurring', message: 'isRecurring must be a boolean' });
    } else {
      cleaned.isRecurring = isRecurring;
    }
  } else if (!partial) {
    cleaned.isRecurring = false;
  }

  return { details, cleaned };
}

export function validateCreateOrReplace(req, res, next) {
  const { details, cleaned } = validateFields(req.body, { partial: false });
  if (details.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details });
  }
  req.validatedBody = cleaned;
  next();
}

export function validatePatch(req, res, next) {
  const { details, cleaned } = validateFields(req.body, { partial: true });
  if (details.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details });
  }
  req.validatedBody = cleaned;
  next();
}
