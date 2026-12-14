'use strict';
const get = id => document.getElementById(id);
const form = document.querySelector('form');
const preferences = ['guests', 'servings'];
const fields = ['name', 'email', 'kind', 'date', 'items'];
const key = 'north-star-bakery:cookie-plan:v1';
const packSize = 6;

function calculatePlan() {
  const guests = get('guests').valueAsNumber;
  const servings = Number(get('servings').value);
  if (!get('guests').validity.valid || ![1, 2, 3].includes(servings)) return null;
  const needed = guests * servings;
  const packs = Math.ceil(needed / packSize);
  return { guests, servings, needed, packs, total: packs * packSize };
}

function renderPlan(restored = false) {
  const plan = calculatePlan();
  get('use').disabled = !plan;
  get('memory').textContent = '';
  if (!plan) {
    get('estimate').textContent = 'Enter a whole number from 1 to 100.';
    return;
  }
  const { guests, servings, needed, packs, total } = plan;
  get('estimate').textContent = needed + ' needed · ' + packs +
    (packs === 1 ? ' pack' : ' packs') + ' · ' + total + ' cookies · ' + (total - needed) + ' extra';
  try {
    localStorage.setItem(key, JSON.stringify({ guests, servings }));
    get('memory').textContent = restored ? 'Restored from this browser: ' + guests +
      ' guests, ' + servings + ' per guest.' : 'Guest count and serving size saved in this browser.';
  } catch {
    get('memory').textContent = 'Storage is unavailable. You can still calculate a quantity.';
  }
}

function restorePlan() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Number.isInteger(saved.guests) && saved.guests >= 1 &&
        saved.guests <= 100 && [1, 2, 3].includes(saved.servings)) {
      preferences.forEach(id => { get(id).value = saved[id]; });
      return true;
    }
  } catch { /* Continue with defaults if browser storage is unavailable. */ }
  return false;
}

function messageFor(id) {
  const field = get(id);
  const value = field.value.trim();
  if (id === 'name' && !value) return 'Enter your full name.';
  if (id === 'email' && (!value || field.validity.typeMismatch)) return 'Enter a valid email address.';
  if (id === 'kind' && !value) return 'Choose a request type.';
  if (id === 'items' && !value) return 'Enter your items or a question.';
  if (id === 'date') {
    if (field.validity.badInput) return 'Enter a complete date.';
    if (!value && get('kind').value === 'order') return 'Choose a pickup date for your preorder.';
    if (value) {
      const day = new Date(value + 'T00:00:00');
      if (day < new Date().setHours(0, 0, 0, 0)) return 'Choose today or a future date.';
      if (day.getDay() < 2) return 'Choose Tuesday through Saturday when the bakery is open.';
    }
  }
  return '';
}

function validate(id) {
  const error = messageFor(id);
  get(id + '-error').textContent = error;
  get(id).setAttribute('aria-invalid', String(Boolean(error)));
  return !error;
}

function addPlan() {
  const plan = calculatePlan();
  if (!plan) return;
  const line = 'Chocolate chip cookies: ' + plan.total + ' (' + plan.packs +
    (plan.packs === 1 ? ' pack)' : ' packs)');
  const notes = get('items').value.split('\n').filter(s =>
    !/^Chocolate chip cookies: \d+ \(\d+ packs?\)$/.test(s)).join('\n').trimEnd();
  const updated = notes ? notes + '\n' + line : line;
  if (updated.length > get('items').maxLength) {
    get('memory').textContent = 'Shorten the item details before adding cookies.';
    return;
  }
  get('items').value = updated;
  get('kind').value = 'order';
  get('kind').dispatchEvent(new Event('input', { bubbles: true }));
  validate('items');
  get('date').focus();
  get('result').textContent = 'Cookies added. Choose a pickup date and review your details.';
}

fields.forEach(id => {
  const error = document.createElement('span');
  error.className = 'error';
  error.id = id + '-error';
  error.setAttribute('aria-live', 'polite');
  get(id).after(error);
  get(id).setAttribute('aria-describedby', error.id);
});
form.noValidate = true;
form.addEventListener('input', event => {
  get('result').textContent = '';
  const id = event.target.id;
  if (id === 'kind') {
    get('date').required = get('kind').value === 'order';
    if (get('date-error').textContent) validate('date');
  }
  if (fields.includes(id) && get(id + '-error').textContent) validate(id);
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const invalid = fields.filter(id => !validate(id));
  if (invalid.length) {
    get('result').textContent = 'Correct the highlighted fields to continue.';
    get(invalid[0]).focus();
    return;
  }
  get('result').textContent = 'Review complete. Your entries passed validation. Demo only, nothing was sent.';
});
preferences.forEach(id => get(id).addEventListener('input', () => renderPlan()));
get('use').addEventListener('click', addPlan);
renderPlan(restorePlan());
