const form = document.getElementById('expense-form');
const list = document.getElementById('expense-list');
const filter = document.getElementById('filter');
const message = document.getElementById('message');
const empty = document.getElementById('empty');
const dateInput = document.getElementById('date');

dateInput.value = new Date().toISOString().slice(0, 10);

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message ${type}`;
  message.hidden = false;
}

function hideMessage() {
  message.hidden = true;
}

function createCell(text, className) {
  const td = document.createElement('td');
  td.textContent = text;
  if (className) td.className = className;
  return td;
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

    tr.appendChild(createCell(expense.date));
    tr.appendChild(categoryCell);
    tr.appendChild(createCell(expense.note || '—'));
    tr.appendChild(createCell(`${expense.amount.toLocaleString('ru-RU')} ${expense.currency}`, 'num'));
    tr.appendChild(createCell(expense.isRecurring ? 'yes' : 'no'));

    list.appendChild(tr);
  }
}

async function loadExpenses() {
  const category = filter.value;
  const url = category ? `/api/expenses?category=${encodeURIComponent(category)}` : '/api/expenses';

  try {
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) {
      showMessage(data.error || 'Failed to load expenses', 'error');
      return;
    }
    renderExpenses(data);
  } catch {
    showMessage('Could not connect to the server', 'error');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideMessage();

  const payload = {
    amount: Number(document.getElementById('amount').value),
    currency: document.getElementById('currency').value,
    category: document.getElementById('category').value,
    date: dateInput.value,
    note: document.getElementById('note').value,
    isRecurring: document.getElementById('isRecurring').checked
  };

  try {
    const response = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();

    if (!response.ok) {
      showMessage(data.error || 'Request failed', 'error');
      return;
    }

    showMessage('Expense added', 'success');
    form.reset();
    dateInput.value = new Date().toISOString().slice(0, 10);
    await loadExpenses();
  } catch {
    showMessage('Could not connect to the server', 'error');
  }
});

filter.addEventListener('change', loadExpenses);

loadExpenses();
