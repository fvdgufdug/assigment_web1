const form = document.getElementById('expense-form');
const formTitle = document.getElementById('form-title');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit');
const list = document.getElementById('expense-list');
const message = document.getElementById('message');
const empty = document.getElementById('empty');
const loading = document.getElementById('loading');
const dateInput = document.getElementById('date');
const categorySelect = document.getElementById('category');
const searchInput = document.getElementById('search');
const filterCategory = document.getElementById('filter-category');
const sortField = document.getElementById('sort-field');
const sortOrder = document.getElementById('sort-order');
const pageLimit = document.getElementById('page-limit');
const prevPageBtn = document.getElementById('prev-page');
const nextPageBtn = document.getElementById('next-page');
const pageInfo = document.getElementById('page-info');
const detailCard = document.getElementById('detail-card');
const detailBody = document.getElementById('detail-body');
const closeDetailBtn = document.getElementById('close-detail');

const statTotal = document.getElementById('stat-total');
const statRecurring = document.getElementById('stat-recurring');
const statKzt = document.getElementById('stat-kzt');
const statFx = document.getElementById('stat-fx');

const fxBase = document.getElementById('fx-base');
const fxTo = document.getElementById('fx-to');
const fxBtn = document.getElementById('fx-btn');
const fxResult = document.getElementById('fx-result');

let editingId = null;
let currentPage = 1;
let totalPages = 1;
let searchTimer = null;

dateInput.value = new Date().toISOString().slice(0, 10);

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type}`;
  message.hidden = false;
}

function hideMessage() {
  message.hidden = true;
}

function formatApiError(data, fallback) {
  if (Array.isArray(data.details) && data.details.length > 0) {
    return data.details.map((d) => `${d.field}: ${d.message}`).join(' | ');
  }
  return data.message || data.error || fallback;
}

function resetFormMode() {
  editingId = null;
  formTitle.textContent = 'Add expense';
  submitBtn.textContent = 'Add';
  cancelEditBtn.hidden = true;
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
}

function startEdit(expense) {
  editingId = expense.id;
  formTitle.textContent = 'Edit expense';
  submitBtn.textContent = 'Save changes';
  cancelEditBtn.hidden = false;
  document.getElementById('amount').value = expense.amount;
  document.getElementById('currency').value = expense.currency;
  categorySelect.value = String(expense.categoryId);
  dateInput.value = expense.date;
  document.getElementById('note').value = expense.note || '';
  document.getElementById('isRecurring').checked = Boolean(expense.isRecurring);
  hideMessage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function createCell(text, className) {
  const td = document.createElement('td');
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function renderDetails(expense) {
  detailBody.replaceChildren();
  const pairs = [
    ['ID', String(expense.id)],
    ['Date', expense.date],
    ['Category', expense.category],
    ['Amount', `${expense.amount.toLocaleString('ru-RU')} ${expense.currency}`],
    ['Recurring', expense.isRecurring ? 'Yes' : 'No'],
    ['Note', expense.note || '—']
  ];
  for (const [label, value] of pairs) {
    const div = document.createElement('div');
    div.className = 'detail-item';
    const strong = document.createElement('strong');
    strong.textContent = label;
    const span = document.createElement('span');
    span.textContent = value;
    div.appendChild(strong);
    div.appendChild(span);
    detailBody.appendChild(div);
  }
  detailCard.hidden = false;
}

async function loadCategories() {
  try {
    const response = await fetch('/api/categories');
    if (!response.ok) return;
    const categories = await response.json();

    categorySelect.replaceChildren();
    filterCategory.replaceChildren();

    const allOpt = document.createElement('option');
    allOpt.value = '';
    allOpt.textContent = 'All categories';
    filterCategory.appendChild(allOpt);

    for (const cat of categories) {
      const formOpt = document.createElement('option');
      formOpt.value = String(cat.id);
      formOpt.textContent = cat.name;
      categorySelect.appendChild(formOpt);

      const filterOpt = document.createElement('option');
      filterOpt.value = cat.name;
      filterOpt.textContent = cat.name;
      filterCategory.appendChild(filterOpt);
    }
  } catch {}
}

async function loadExchangeRate() {
  fxResult.className = '';
  fxResult.textContent = 'Loading exchange rate...';
  const params = new URLSearchParams({
    base: fxBase.value,
    to: fxTo.value
  });
  try {
    const response = await fetch(`/api/external?${params.toString()}`);
    const data = await response.json();
    if (!response.ok) {
      fxResult.className = 'fx-error';
      fxResult.textContent = formatApiError(data, 'External API is unavailable');
      return;
    }
    fxResult.textContent = `1 ${data.base} = ${data.rate} ${data.target} (updated: ${data.date})`;
  } catch {
    fxResult.className = 'fx-error';
    fxResult.textContent = 'Could not reach the server for exchange rates';
  }
}

async function viewExpense(id) {
  hideMessage();
  try {
    const response = await fetch(`/api/expenses/${encodeURIComponent(id)}`);
    const data = await response.json();
    if (!response.ok) {
      showMessage(formatApiError(data, 'Failed to load details'), 'error');
      return;
    }
    renderDetails(data);
  } catch {
    showMessage('Could not connect to the server', 'error');
  }
}

async function toggleRecurring(expense) {
  hideMessage();
  try {
    const response = await fetch(`/api/expenses/${encodeURIComponent(expense.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isRecurring: !expense.isRecurring })
    });
    const data = await response.json();
    if (!response.ok) {
      showMessage(formatApiError(data, 'Failed to update expense'), 'error');
      return;
    }
    showMessage('Expense updated', 'success');
    await Promise.all([loadExpenses(), loadStats()]);
  } catch {
    showMessage('Could not connect to the server', 'error');
  }
}

async function removeExpense(expense) {
  const ok = confirm(`Delete "${expense.note || expense.category}" (${expense.amount} ${expense.currency})?`);
  if (!ok) return;
  hideMessage();
  try {
    const response = await fetch(`/api/expenses/${encodeURIComponent(expense.id)}`, {
      method: 'DELETE'
    });
    if (!response.ok) {
      const data = await response.json();
      showMessage(formatApiError(data, 'Failed to delete expense'), 'error');
      return;
    }
    if (editingId === expense.id) resetFormMode();
    detailCard.hidden = true;
    showMessage('Expense deleted', 'success');
    await Promise.all([loadExpenses(), loadStats()]);
  } catch {
    showMessage('Could not connect to the server', 'error');
  }
}

function renderExpenses(expenses) {
  list.replaceChildren();
  empty.hidden = expenses.length > 0;

  for (const expense of expenses) {
    const tr = document.createElement('tr');

    const categoryCell = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = expense.category;
    categoryCell.appendChild(badge);

    const actionsCell = document.createElement('td');
    actionsCell.className = 'actions-cell';

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn-small btn-secondary';
    viewBtn.textContent = 'View';
    viewBtn.addEventListener('click', () => viewExpense(expense.id));

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-small btn-secondary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEdit(expense));

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn-small btn-secondary';
    toggleBtn.textContent = expense.isRecurring ? 'Unset rec' : 'Set rec';
    toggleBtn.addEventListener('click', () => toggleRecurring(expense));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn-small btn-danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => removeExpense(expense));

    actionsCell.appendChild(viewBtn);
    actionsCell.appendChild(editBtn);
    actionsCell.appendChild(toggleBtn);
    actionsCell.appendChild(delBtn);

    tr.appendChild(createCell(expense.date));
    tr.appendChild(categoryCell);
    tr.appendChild(createCell(expense.note || '—'));
    tr.appendChild(createCell(`${expense.amount.toLocaleString('ru-RU')} ${expense.currency}`, 'num'));
    tr.appendChild(createCell(expense.isRecurring ? 'yes' : 'no'));
    tr.appendChild(actionsCell);

    list.appendChild(tr);
  }
}

function updatePagination(pagination) {
  currentPage = pagination.page;
  totalPages = Math.max(1, pagination.totalPages);
  pageInfo.textContent = `Page ${pagination.page} of ${totalPages} (${pagination.totalItems} items)`;
  prevPageBtn.disabled = pagination.page <= 1;
  nextPageBtn.disabled = pagination.page >= pagination.totalPages;
}

async function loadStats() {
  try {
    const response = await fetch('/api/expenses/stats');
    if (!response.ok) return;
    const stats = await response.json();
    statTotal.textContent = String(stats.totalCount);
    statRecurring.textContent = String(stats.recurringCount);
    const kzt = stats.totalsByCurrency.KZT || 0;
    const usd = stats.totalsByCurrency.USD || 0;
    const eur = stats.totalsByCurrency.EUR || 0;
    statKzt.textContent = `${kzt.toLocaleString('ru-RU')} KZT`;
    statFx.textContent = `${usd} USD · ${eur} EUR`;
  } catch {}
}

async function loadExpenses() {
  loading.hidden = false;
  const params = new URLSearchParams({
    sort: sortField.value,
    order: sortOrder.value,
    page: String(currentPage),
    limit: pageLimit.value
  });
  if (filterCategory.value) params.set('category', filterCategory.value);
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());

  try {
    const response = await fetch(`/api/expenses?${params.toString()}`);
    const data = await response.json();
    loading.hidden = true;

    if (!response.ok) {
      showMessage(formatApiError(data, 'Failed to load expenses'), 'error');
      return;
    }

    if (data.pagination.totalPages > 0 && currentPage > data.pagination.totalPages) {
      currentPage = data.pagination.totalPages;
      return loadExpenses();
    }

    renderExpenses(data.data);
    updatePagination(data.pagination);
  } catch {
    loading.hidden = true;
    showMessage('Could not connect to the server', 'error');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideMessage();

  const payload = {
    amount: Number(document.getElementById('amount').value),
    currency: document.getElementById('currency').value,
    categoryId: Number(categorySelect.value),
    date: dateInput.value,
    note: document.getElementById('note').value,
    isRecurring: document.getElementById('isRecurring').checked
  };

  const url = editingId ? `/api/expenses/${encodeURIComponent(editingId)}` : '/api/expenses';
  const method = editingId ? 'PUT' : 'POST';

  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok) {
      showMessage(formatApiError(data, 'Request failed'), 'error');
      return;
    }

    showMessage(editingId ? 'Expense updated' : 'Expense added', 'success');
    resetFormMode();
    await Promise.all([loadExpenses(), loadStats()]);
  } catch {
    showMessage('Could not connect to the server', 'error');
  }
});

cancelEditBtn.addEventListener('click', resetFormMode);
closeDetailBtn.addEventListener('click', () => { detailCard.hidden = true; });
fxBtn.addEventListener('click', loadExchangeRate);

filterCategory.addEventListener('change', () => {
  currentPage = 1;
  loadExpenses();
});
sortField.addEventListener('change', () => {
  currentPage = 1;
  loadExpenses();
});
sortOrder.addEventListener('change', () => {
  currentPage = 1;
  loadExpenses();
});
pageLimit.addEventListener('change', () => {
  currentPage = 1;
  loadExpenses();
});
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentPage = 1;
    loadExpenses();
  }, 250);
});

prevPageBtn.addEventListener('click', () => {
  if (currentPage > 1) {
    currentPage -= 1;
    loadExpenses();
  }
});

nextPageBtn.addEventListener('click', () => {
  if (currentPage < totalPages) {
    currentPage += 1;
    loadExpenses();
  }
});

Promise.all([loadCategories(), loadExpenses(), loadStats(), loadExchangeRate()]);
