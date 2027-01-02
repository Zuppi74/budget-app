const STORAGE_KEY = 'budgetapp_data_v2';
const OLD_STORAGE_KEY = 'budgetapp_data_v1';

const CHART_COLORS = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)',
  'var(--chart-6)', 'var(--chart-7)', 'var(--chart-8)', 'var(--chart-9)', 'var(--chart-10)'
];

const ICON_OPTIONS = [
  '🛒', '🍔', '🍎', '🥖', '🧀', '🥩', '🥬', '🍳', '☕', '🍺', '🍷', '🍕', '🍽️', '🍩', '🍫',
  '🏠', '🔑', '💡', '🔥', '💧', '🛋️', '🛏️', '🚿', '🧹', '🧺', '🔧', '🪴',
  '🚗', '⛽', '🚌', '🚆', '🚲', '🛴', '✈️', '🅿️', '🚕', '🚢', '🛣️',
  '💊', '🏥', '🩺', '🦷', '👓', '🧘', '💪', '🧠', '🩹',
  '🛍️', '👕', '👗', '👟', '👜', '💄', '✂️', '💇', '💍',
  '🎉', '🎬', '🎮', '🎵', '📚', '🎨', '🏋️', '⚽', '🏀', '🎿', '🏊', '🎣', '🎫', '🏖️', '🎪', '🎯',
  '📱', '💻', '📶', '📺', '🎧', '🖨️', '⌚',
  '💰', '💳', '🏦', '📈', '📉', '🎁', '💸', '🧾', '🪙',
  '🐶', '🐱', '🐟', '👶', '🧒', '🎓', '🏫', '🧸',
  '☀️', '🌧️', '🌍', '🗺️', '📷', '🔒', '🧳', '⚖️', '🕯️', '⛪',
  '📦', '❓'
];

const DEFAULT_DATA = {
  categoryGroups: [
    { id: 'grp-bedurfnisse', name: 'Bedürfnisse', collapsed: false, categories: [
      { id: 'cat-lebensmittel', name: 'Lebensmittel', icon: '🛒' },
      { id: 'cat-freizeit', name: 'Freizeit', icon: '🎉' },
      { id: 'cat-gesundheit', name: 'Gesundheit', icon: '💊' },
      { id: 'cat-shopping', name: 'Shopping', icon: '🛍️' }
    ] },
    { id: 'grp-fixkosten', name: 'Fixkosten', collapsed: false, categories: [
      { id: 'cat-wohnen', name: 'Wohnen', icon: '🏠' },
      { id: 'cat-transport', name: 'Transport', icon: '🚌' }
    ] },
    { id: 'grp-sonstiges', name: 'Sonstiges', collapsed: false, categories: [
      { id: 'cat-sonstiges', name: 'Sonstiges', icon: '📦' }
    ] }
  ],
  incomeCategories: ['Gehalt', 'Nebeneinkommen', 'Sonstiges'],
  budgets: {},
  accounts: [
    { id: 'acc-lohnkonto', name: 'Lohnkonto', type: 'Lohnkonto', balance: 0 }
  ],
  entries: [],
  recurring: [],
  depots: [],
  forecast: { positions: [] },
  savingsGoals: [],
  recentMoves: []
};

function defaultAccount() {
  return { id: uid(), name: 'Lohnkonto', type: 'Lohnkonto', balance: 0 };
}

function ensureAccounts(d) {
  if (!d.accounts || d.accounts.length === 0) {
    const acc = defaultAccount();
    d.accounts = [acc];
    d.entries = (d.entries || []).map(e => e.account ? e : { ...e, account: acc.id });
  }
  return d;
}

const currencyFmt = new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' });

function formatCurrency(amount) {
  const formatted = currencyFmt.format(Math.abs(amount));
  return amount < 0 ? `-${formatted}` : formatted;
}

const numberFmt = new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* Ohne "CHF"-Präfix für enge Tabellen (z.B. die Forecast-Monatstabelle auf
   dem Handy), wo jedes Zeichen für die Spaltenbreite zählt. */
function formatAmountCompact(amount) {
  const formatted = numberFmt.format(Math.abs(amount));
  return amount < 0 ? `-${formatted}` : formatted;
}

const foreignCurrencyFmtCache = {};

/* Für Depot-Transaktionen in Fremdwährung: formatiert im eingegebenen
   Code statt immer in CHF. Fällt bei ungültigen/frei getippten Codes auf
   eine einfache "CODE Betrag"-Darstellung zurück statt abzustürzen. */
function formatAmountInCurrency(amount, currencyCode) {
  const code = (currencyCode || 'CHF').toUpperCase();
  if (code === 'CHF') return formatCurrency(amount);
  if (!foreignCurrencyFmtCache[code]) {
    try {
      foreignCurrencyFmtCache[code] = new Intl.NumberFormat('de-CH', { style: 'currency', currency: code });
    } catch (e) {
      foreignCurrencyFmtCache[code] = null;
    }
  }
  const fmt = foreignCurrencyFmtCache[code];
  if (!fmt) {
    const formatted = quantityFmt.format(Math.abs(amount));
    return `${amount < 0 ? '-' : ''}${code} ${formatted}`;
  }
  const formatted = fmt.format(Math.abs(amount));
  return amount < 0 ? `-${formatted}` : formatted;
}

const quantityFmt = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 6 });

function formatQuantity(qty) {
  return quantityFmt.format(qty);
}
const monthFmt = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });
const monthOnlyFmt = new Intl.DateTimeFormat('de-DE', { month: 'long' });
const dateFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

let data = loadData();
let undoStack = [];
let redoStack = [];

const today = new Date();
const state = {
  year: today.getFullYear(),
  month: today.getMonth(),
  reportYear: today.getFullYear(),
  currentType: 'expense',
  view: 'overview',
  entryFilters: { text: '', dateFrom: '', dateTo: '', categoryGroup: 'all', category: 'all', account: 'all', label: 'all' },
  weekOverrides: new Map()
};

function structuredCloneData(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function uid() {
  return (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
}

function migrateOldData(old) {
  const nameToId = {};
  const categories = (old.categories.expense || []).map(name => {
    const id = uid();
    nameToId[name] = id;
    return { id, name };
  });
  const categoryGroups = [{ id: uid(), name: 'Kategorien', collapsed: false, categories }];
  const incomeCategories = old.categories.income || [];
  const entries = (old.entries || []).map(e => {
    if (e.type === 'expense') {
      return { ...e, category: nameToId[e.category] || null };
    }
    return e;
  });
  return ensureAccounts({ categoryGroups, incomeCategories, budgets: {}, entries, recurring: [], depots: [], forecast: { positions: [] }, recentMoves: [] });
}

/* Ergänzt Felder, die es in älteren Ständen noch nicht gab. Gilt für
   localStorage genauso wie für importierte Backup-Dateien. */
function normalizeData(d) {
  d.budgets = d.budgets || {};
  d.recentMoves = d.recentMoves || [];
  d.recurring = d.recurring || [];
  d.depots = d.depots || [];
  d.forecast = d.forecast || { positions: [] };
  d.forecast.positions = d.forecast.positions || [];
  d.savingsGoals = d.savingsGoals || [];
  d.depots.forEach(depot => (depot.holdings || []).forEach(ensureHoldingPrice));
  // Gruppen starten beim Laden/Import immer eingeklappt (nur Ansichtszustand).
  (d.categoryGroups || []).forEach(g => { g.collapsed = true; });
  return ensureAccounts(d);
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.categoryGroups) return normalizeData(parsed);
    }
    const oldRaw = localStorage.getItem(OLD_STORAGE_KEY);
    if (oldRaw) {
      const oldParsed = JSON.parse(oldRaw);
      if (oldParsed.categories) return migrateOldData(oldParsed);
    }
    return structuredCloneData(DEFAULT_DATA);
  } catch (e) {
    return structuredCloneData(DEFAULT_DATA);
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    showStorageWarning();
  }
}

function showStorageWarning() {
  if (document.getElementById('storage-warning')) return;
  const banner = document.createElement('div');
  banner.id = 'storage-warning';
  banner.className = 'storage-warning';
  banner.textContent = 'Deine Änderungen können in diesem Browser nicht dauerhaft gespeichert werden (z. B. wenn die Datei direkt per Doppelklick geöffnet wurde). Starte die App stattdessen über einen lokalen Server, oder öffne sie in einem anderen Browser.';
  document.body.prepend(banner);
}

function addRecentMove(description) {
  data.recentMoves = data.recentMoves || [];
  data.recentMoves.unshift({ time: new Date().toISOString(), description });
  if (data.recentMoves.length > 30) data.recentMoves.length = 30;
}

function mutate(description, fn) {
  undoStack.push({ data: structuredCloneData(data), description });
  if (undoStack.length > 50) undoStack.shift();
  redoStack = [];
  fn();
  addRecentMove(description);
  saveData();
  updateUndoRedoButtons();
  render();
}

/* Der Rückgängig/Wiederholen-Shortcut wirkt global, auch während ein Modal
   offen ist (siehe keydown-Handler). render() deckt nur die Hauptansicht ab,
   also müssen Modal-Inhalte mit eigenem, nicht datengebundenem State separat
   aufgefrischt werden. */
function refreshOpenModalContent() {
  if (!document.getElementById('recurring-modal').classList.contains('hidden')) {
    renderRecurringList();
  }
}

function undo() {
  if (undoStack.length === 0) return;
  const entry = undoStack.pop();
  redoStack.push({ data: structuredCloneData(data), description: entry.description });
  data = entry.data;
  addRecentMove(`Rückgängig: ${entry.description}`);
  saveData();
  updateUndoRedoButtons();
  render();
  refreshOpenModalContent();
}

function redo() {
  if (redoStack.length === 0) return;
  const entry = redoStack.pop();
  undoStack.push({ data: structuredCloneData(data), description: entry.description });
  data = entry.data;
  addRecentMove(`Wiederholt: ${entry.description}`);
  saveData();
  updateUndoRedoButtons();
  render();
  refreshOpenModalContent();
}

function updateUndoRedoButtons() {
  document.getElementById('btn-undo').disabled = undoStack.length === 0;
  document.getElementById('btn-redo').disabled = redoStack.length === 0;
}

function findCategory(categoryId) {
  for (const group of data.categoryGroups) {
    const category = group.categories.find(c => c.id === categoryId);
    if (category) return { group, category };
  }
  return null;
}

function getCategoryName(categoryId) {
  const found = findCategory(categoryId);
  return found ? found.category.name : 'Gelöschte Kategorie';
}

function getCategoryIcon(categoryId) {
  const found = findCategory(categoryId);
  return found && found.category.icon ? found.category.icon : '';
}

function getCategoryDisplayName(categoryId) {
  const icon = getCategoryIcon(categoryId);
  const name = getCategoryName(categoryId);
  return icon ? `${icon} ${name}` : name;
}

function getEntryCategoryLabel(entry) {
  if (entry.type === 'transfer') {
    return `${getAccountName(entry.fromAccount)} → ${getAccountName(entry.toAccount)}`;
  }
  if (entry.type === 'settlement') return `Zahlung ${entry.direction === 'in' ? 'von' : 'an'} ${PARTNER}`;
  if (entry.type === 'adjustment') return 'Korrektur Kontostand';
  return entry.type === 'expense' ? getCategoryName(entry.category) : entry.category;
}

function findAccount(accountId) {
  return data.accounts.find(a => a.id === accountId) || null;
}

function getAccountName(accountId) {
  const account = findAccount(accountId);
  return account ? account.name : 'Gelöschtes Konto';
}

/* Stand von heute: Buchungen mit künftigem Datum zählen noch nicht, damit
   der Betrag mit der Bank übereinstimmt. */
function getAccountCurrentBalance(accountId) {
  const account = findAccount(accountId);
  return account ? roundCents(getAccountBalanceUpTo(account, localDateStr())) : 0;
}

/* ---------- Geteilte Ausgaben ----------
   Bei einer geteilten Ausgabe ist entry.amount nur der eigene Anteil, damit
   Budget und Auswertung ohne Sonderfall stimmen. Der Rest steht in
   entry.split = { total, partnerShare, percent, paidBy: 'me' | 'partner' }.
   Zahlungen zum Ausgleich sind Einträge mit type 'settlement' und
   direction 'in' (Freundin zahlt mir) oder 'out'; sie zählen weder als
   Einnahme noch als Ausgabe. */
const PARTNER = 'Freundin';

function roundCents(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function buildSplit(total, percent, paidBy) {
  return { total, percent, paidBy, partnerShare: roundCents(total * percent / 100) };
}

/* Um wie viel eine Buchung den Stand eines Kontos wirklich verändert. */
function getEntryAccountDelta(e, accountId) {
  if (e.type === 'transfer') {
    if (e.fromAccount === accountId) return -e.amount;
    if (e.toAccount === accountId) return e.amount;
    return 0;
  }
  if (e.account !== accountId) return 0;
  if (e.type === 'income') return e.amount;
  if (e.type === 'settlement' || e.type === 'adjustment') return e.direction === 'in' ? e.amount : -e.amount;
  if (e.split) return e.split.paidBy === 'me' ? -e.split.total : 0;
  return -e.amount;
}

/* Wirkung auf den offenen Betrag: positiv = Freundin schuldet mir. */
function getPartnerDelta(e) {
  if (e.type === 'settlement') return e.direction === 'in' ? -e.amount : e.amount;
  if (e.type !== 'expense' || !e.split) return 0;
  return e.split.paidBy === 'me' ? e.split.partnerShare : -e.amount;
}

function localDateStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* Nur Buchungen bis heute, geplante sind noch nicht geschuldet. "open" sind
   alle seit dem letzten Mal, als der offene Betrag null war. */
function getPartnerLedger() {
  const todayStr = localDateStr();
  const items = data.entries
    .filter(e => (e.type === 'settlement' || (e.type === 'expense' && e.split)) && e.date <= todayStr)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.type === 'settlement') - (b.type === 'settlement'));
  let balance = 0;
  let settledCount = 0;
  items.forEach((e, i) => {
    balance = roundCents(balance + getPartnerDelta(e));
    if (Math.abs(balance) < 0.005) settledCount = i + 1;
  });
  return { balance, settled: items.slice(0, settledCount).reverse(), open: items.slice(settledCount).reverse() };
}

function getPartnerBalanceText(balance) {
  if (Math.abs(balance) < 0.005) return 'Alles ausgeglichen';
  return balance > 0 ? `${PARTNER} schuldet dir` : `Du schuldest ${PARTNER}`;
}

function renderPartnerPanel() {
  const used = data.entries.some(e => e.type === 'settlement' || e.split);
  document.getElementById('partner-panel').classList.toggle('hidden', !used);
  if (!used) return;
  const { balance, open } = getPartnerLedger();
  const settled = Math.abs(balance) < 0.005;
  document.getElementById('partner-summary').innerHTML = `
    <button type="button" class="partner-main" data-open-partner>
      <span>
        <span class="partner-text">${getPartnerBalanceText(balance)}</span>
        <span class="partner-sub">${settled ? 'Verlauf ansehen' : `${open.length} ${open.length === 1 ? 'Buchung' : 'Buchungen'} offen`} ›</span>
      </span>
      <strong class="${balance > 0.005 ? 'positive' : ''}">${formatCurrency(Math.abs(balance))}</strong>
    </button>
    ${settled ? '' : '<button type="button" class="btn-secondary partner-settle" data-open-settlement>Zahlung erfassen</button>'}`;
}

function renderPartnerModal() {
  const { balance, open, settled } = getPartnerLedger();
  const row = (e) => {
    const delta = getPartnerDelta(e);
    const title = e.type === 'settlement' ? getEntryCategoryLabel(e) : getCategoryDisplayName(e.category);
    const meta = e.type === 'settlement'
      ? [getAccountName(e.account), e.note]
      : [`${e.split.paidBy === 'me' ? 'Du hast' : `${PARTNER} hat`} ${formatAmountCompact(e.split.total)} bezahlt`, e.note];
    return `
      <div class="entry-row" data-id="${e.id}" data-type="${e.type}">
        <div class="entry-main">
          <span class="entry-category-row">
            <span class="entry-date">${dateFmt.format(new Date(e.date + 'T00:00:00'))} ·</span>
            <span class="entry-category">${escapeHtml(title)}</span>
          </span>
          <span class="entry-meta">${meta.filter(Boolean).map(escapeHtml).join(' · ')}</span>
        </div>
        <span class="entry-amount">${delta < 0 ? '−' : '+'} ${formatAmountCompact(Math.abs(delta))}</span>
      </div>`;
  };
  document.getElementById('partner-modal-summary').innerHTML =
    `<span>${getPartnerBalanceText(balance)}</span><strong>${formatCurrency(Math.abs(balance))}</strong>`;
  document.getElementById('partner-modal-list').innerHTML = `
    ${open.map(row).join('') || '<p class="empty-hint">Keine offenen Buchungen.</p>'}
    ${settled.length ? `<details class="partner-settled"><summary>Bereits ausgeglichen (${settled.length})</summary>${settled.map(row).join('')}</details>` : ''}`;
}

function setSettlementDirection(direction) {
  document.getElementById('settlement-form').dataset.direction = direction;
  document.querySelectorAll('[data-settlement-direction]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.settlementDirection === direction);
  });
}

function openSettlementModal(entryId) {
  const form = document.getElementById('settlement-form');
  const entry = entryId ? data.entries.find(e => e.id === entryId) : null;
  if (entryId && !entry) return;
  form.reset();
  form.dataset.entryId = entryId || '';
  populateAccountSelect('settlement-account');
  const isAdjustment = !!entry && entry.type === 'adjustment';
  form.dataset.type = isAdjustment ? 'adjustment' : 'settlement';
  document.getElementById('settlement-title').textContent = isAdjustment ? 'Korrektur bearbeiten' : entry ? 'Zahlung bearbeiten' : 'Zahlung erfassen';
  document.querySelector('[data-settlement-direction="in"]').textContent = isAdjustment ? 'Konto erhöhen' : `${PARTNER} zahlt mir`;
  document.querySelector('[data-settlement-direction="out"]').textContent = isAdjustment ? 'Konto verringern' : `Ich zahle ${PARTNER}`;
  document.getElementById('settlement-hint').textContent = isAdjustment
    ? 'Zählt nicht als Einnahme oder Ausgabe, sondern gleicht nur den Kontostand an die Bank an.'
    : 'Zählt nicht als Einnahme oder Ausgabe, sondern gleicht nur den offenen Betrag aus.';
  document.getElementById('btn-delete-settlement').classList.toggle('hidden', !entry);
  if (entry) {
    setSettlementDirection(entry.direction);
    document.getElementById('settlement-amount').value = entry.amount;
    document.getElementById('settlement-account').value = entry.account;
    document.getElementById('settlement-date').value = entry.date;
    document.getElementById('settlement-note').value = entry.note || '';
  } else {
    const { balance } = getPartnerLedger();
    setSettlementDirection(balance < 0 ? 'out' : 'in');
    document.getElementById('settlement-amount').value = Math.abs(balance) < 0.005 ? '' : Math.abs(balance).toFixed(2);
    document.getElementById('settlement-date').value = localDateStr();
  }
  openModal('settlement-modal');
}

function handleSettlementSubmit(ev) {
  ev.preventDefault();
  const form = document.getElementById('settlement-form');
  const values = {
    direction: form.dataset.direction,
    amount: roundCents(parseFloat(document.getElementById('settlement-amount').value)),
    account: document.getElementById('settlement-account').value,
    date: document.getElementById('settlement-date').value,
    note: document.getElementById('settlement-note').value.trim()
  };
  if (!values.amount || values.amount <= 0 || !values.account || !values.date) return;
  const id = form.dataset.entryId;
  const type = form.dataset.type;
  const label = getEntryCategoryLabel({ type, ...values });
  mutate(`${label} ${id ? 'bearbeitet' : 'erfasst'} (${formatCurrency(values.amount)})`, () => {
    if (id) Object.assign(data.entries.find(e => e.id === id), values);
    else data.entries.push({ id: uid(), type, ...values });
  });
  closeModal('settlement-modal');
}

function deleteCurrentSettlement() {
  const id = document.getElementById('settlement-form').dataset.entryId;
  const entry = data.entries.find(e => e.id === id);
  if (!entry) return;
  mutate(`${getEntryCategoryLabel(entry)} gelöscht (${formatCurrency(entry.amount)})`, () => {
    data.entries = data.entries.filter(e => e.id !== id);
  });
  closeModal('settlement-modal');
}

/* ---------- Kontostände abgleichen ----------
   Differenzen zur Bank werden als Einträge mit type 'adjustment' gebucht
   (amount immer positiv, direction 'in' oder 'out'). data.lastReconciled
   ist das Datum des letzten Abgleichs und steuert den Monatshinweis. */
const RECONCILE_SNOOZE_KEY = 'budgetapp_reconcile_snooze';

function renderReconcileReminder() {
  const last = data.lastReconciled;
  document.getElementById('reconcile-last').textContent = last
    ? `Zuletzt abgeglichen am ${dateFmt.format(new Date(last + 'T00:00:00'))}` : 'Noch nie abgeglichen';
  const todayStr = localDateStr();
  const done = last && last.slice(0, 7) >= todayStr.slice(0, 7);
  const snoozed = (readPref(RECONCILE_SNOOZE_KEY) || '') > todayStr;
  document.getElementById('reconcile-reminder').classList.toggle('hidden', data.entries.length === 0 || !!done || snoozed);
  document.getElementById('reconcile-reminder-text').textContent =
    `${monthOnlyFmt.format(new Date())}: Stimmen deine Kontostände noch mit der Bank überein?`;
}

function snoozeReconcileReminder() {
  const until = new Date();
  until.setDate(until.getDate() + 3);
  writePref(RECONCILE_SNOOZE_KEY, localDateStr(until));
  renderReconcileReminder();
}

function openReconcileModal(focusAccountId) {
  document.getElementById('reconcile-list').innerHTML = data.accounts.map(a => {
    const current = getAccountCurrentBalance(a.id);
    return `
      <div class="reconcile-row" data-account-id="${a.id}">
        <div class="reconcile-info">
          <label for="reconcile-${a.id}">${getAccountTypeIcon(a.type)} ${escapeHtml(a.name)}</label>
          <span>App: ${formatCurrency(current)}</span>
        </div>
        <div class="reconcile-input">
          <button type="button" class="btn-secondary" data-reconcile-sign aria-label="Vorzeichen wechseln">±</button>
          <input type="text" inputmode="decimal" autocomplete="off" id="reconcile-${a.id}" placeholder="${formatAmountCompact(current)}" aria-describedby="reconcile-diff-${a.id}">
        </div>
        <span class="reconcile-diff" id="reconcile-diff-${a.id}" aria-live="polite"></span>
      </div>`;
  }).join('');
  updateReconcileDiffs();
  openModal('reconcile-modal');
  if (focusAccountId) document.getElementById(`reconcile-${focusAccountId}`).focus();
}

/* Leeres Feld = Konto stimmt. diff ist NaN bei ungültiger Eingabe. */
function readReconcileRows() {
  return [...document.querySelectorAll('#reconcile-list .reconcile-row')].map(row => {
    const accountId = row.dataset.accountId;
    const text = row.querySelector('input').value.trim();
    const diff = text === '' ? 0 : roundCents(parseBankAmount(text) - getAccountCurrentBalance(accountId));
    return { row, accountId, text, diff };
  });
}

function updateReconcileDiffs() {
  readReconcileRows().forEach(({ row, text, diff }) => {
    const el = row.querySelector('.reconcile-diff');
    el.classList.toggle('error', isNaN(diff));
    el.textContent = text === '' ? '' : isNaN(diff) ? 'Bitte einen Betrag eingeben'
      : diff === 0 ? '✓ stimmt überein' : `Korrektur: ${diff > 0 ? '+' : '−'} ${formatCurrency(Math.abs(diff))}`;
  });
}

function handleReconcileSubmit(ev) {
  ev.preventDefault();
  const rows = readReconcileRows();
  const invalid = rows.find(r => isNaN(r.diff));
  if (invalid) {
    invalid.row.querySelector('input').focus();
    return;
  }
  const changes = rows.filter(r => r.diff !== 0);
  const date = localDateStr();
  const summary = changes.length === 0 ? 'alles stimmt' : `${changes.length} ${changes.length === 1 ? 'Korrektur' : 'Korrekturen'}`;
  mutate(`Kontostände abgeglichen (${summary})`, () => {
    changes.forEach(({ accountId, diff }) => {
      data.entries.push({
        id: uid(), type: 'adjustment', direction: diff > 0 ? 'in' : 'out', amount: Math.abs(diff),
        account: accountId, date, note: 'Kontoabgleich'
      });
    });
    data.lastReconciled = date;
  });
  closeModal('reconcile-modal');
}

function openEntryByType(id, type) {
  if (type === 'transfer') openAccountTransferModal(id);
  else if (type === 'settlement' || type === 'adjustment') openSettlementModal(id);
  else openEntryModal(id);
}

function monthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function getBudget(categoryId, year, month) {
  const key = monthKey(year, month);
  return (data.budgets[key] && data.budgets[key][categoryId]) || 0;
}

function setBudget(categoryId, year, month, amount) {
  const key = monthKey(year, month);
  if (!data.budgets[key]) data.budgets[key] = {};
  data.budgets[key][categoryId] = amount;
}

function getSpentForCategoryInMonth(categoryId, year, month) {
  return data.entries
    .filter(e => e.type === 'expense' && e.category === categoryId)
    .filter(e => {
      const d = new Date(e.date + 'T00:00:00');
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .reduce((s, e) => s + e.amount, 0);
}

function getCategoryRemainingForMonth(categoryId, year, month) {
  const available = getBudget(categoryId, year, month) + getRolloverForMonth(categoryId, year, month);
  const spent = getSpentForCategoryInMonth(categoryId, year, month);
  return available - spent;
}

function getRolloverForMonth(categoryId, year, month, depth) {
  depth = depth || 0;
  if (depth > 60) return 0;
  if (isBudgetReset(monthKey(year, month))) return 0;
  const prevDate = new Date(year, month - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonth = prevDate.getMonth();
  const prevKey = monthKey(prevYear, prevMonth);
  if (!data.budgets[prevKey]) return 0;

  const prevAssigned = getBudget(categoryId, prevYear, prevMonth);
  const prevRollover = getRolloverForMonth(categoryId, prevYear, prevMonth, depth + 1);
  const prevAvailable = prevAssigned + prevRollover;
  const prevSpent = getSpentForCategoryInMonth(categoryId, prevYear, prevMonth);
  return Math.max(prevAvailable - prevSpent, 0);
}

/* ---------- Budget auf 0 stellen ----------
   data.budgetResets enthält die Monate ("2027-01"), in die kein Übertrag aus
   dem Vormonat mitgenommen wird. Frühere Monate bleiben unverändert. */
function isBudgetReset(key) {
  return (data.budgetResets || []).includes(key);
}

function getCurrentMonthLabel() {
  return monthFmt.format(new Date(state.year, state.month, 1));
}

function openBudgetResetModal() {
  const rollover = getAllCategoriesFlat().reduce((s, c) => s + getRolloverForMonth(c.id, state.year, state.month), 0);
  document.getElementById('budget-reset-form').reset();
  document.getElementById('budget-reset-title').textContent = `Ab ${getCurrentMonthLabel()} auf 0 stellen`;
  document.getElementById('budget-reset-info').textContent =
    `Jetzt: ${formatCurrency(getTotalBudgetForCurrentMonth())} budgetiert, ${formatCurrency(rollover)} aus dem Vormonat übertragen.`;
  openModal('budget-reset-modal');
}

function handleBudgetResetSubmit(e) {
  e.preventDefault();
  const key = monthKey(state.year, state.month);
  const all = document.querySelector('input[name="budget-reset-mode"]:checked').value === 'all';
  mutate(`${all ? 'Budget und Übertrag' : 'Übertrag'} ab ${getCurrentMonthLabel()} auf 0 gestellt`, () => {
    data.budgetResets = [...new Set([...(data.budgetResets || []), key])];
    if (!all) return;
    // Auch spätere Monate leeren, die beim Blättern schon aus dem alten Budget
    // kopiert wurden. Ein leeres Objekt (nicht löschen) verhindert, dass der
    // Vormonat erneut übernommen wird.
    data.budgets[key] = {};
    Object.keys(data.budgets).filter(k => k > key).forEach(k => { data.budgets[k] = {}; });
  });
  closeModal('budget-reset-modal');
}

function restoreBudgetRollover() {
  const key = monthKey(state.year, state.month);
  mutate(`Übertrag in ${getCurrentMonthLabel()} wieder übernommen`, () => {
    data.budgetResets = (data.budgetResets || []).filter(k => k !== key);
  });
}

function getAvailableBudget(categoryId, year, month) {
  return getBudget(categoryId, year, month) + getRolloverForMonth(categoryId, year, month);
}

function carryForwardBudgets() {
  const key = monthKey(state.year, state.month);
  if (data.budgets[key]) return;
  const prevDate = new Date(state.year, state.month - 1, 1);
  const prevKey = monthKey(prevDate.getFullYear(), prevDate.getMonth());
  if (data.budgets[prevKey]) {
    data.budgets[key] = { ...data.budgets[prevKey] };
    saveData();
  }
}

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function generateRecurringEntriesForMonth(year, month) {
  if (!data.recurring || data.recurring.length === 0) return;
  const key = monthKey(year, month);
  let changed = false;

  data.recurring.forEach(r => {
    if (!r.active) return;
    if (key < r.startMonth) return;
    const alreadyExists = data.entries.some(e => e.recurringId === r.id && e.date.slice(0, 7) === key);
    if (alreadyExists) return;

    const day = Math.min(r.dayOfMonth, daysInMonth(year, month));
    const date = `${key}-${String(day).padStart(2, '0')}`;
    data.entries.push({
      id: uid(), type: r.type, amount: r.amount, category: r.category, account: r.account,
      label: r.label, note: r.note, date, recurringId: r.id,
      ...(r.split ? { split: { ...r.split } } : {})
    });
    changed = true;
  });

  if (changed) saveData();
}

function getEntriesForCurrentMonth() {
  return data.entries.filter(e => {
    const d = new Date(e.date + 'T00:00:00');
    return d.getFullYear() === state.year && d.getMonth() === state.month;
  }).sort((a, b) => b.date.localeCompare(a.date));
}

function renderMonthLabel() {
  const label = document.getElementById('current-month');
  const d = new Date(state.year, state.month, 1);
  const text = monthFmt.format(d);
  label.textContent = text.charAt(0).toUpperCase() + text.slice(1);
}

function renderSummary(entries) {
  const income = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const expense = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const balance = income - expense;

  document.getElementById('sum-income').textContent = formatCurrency(income);
  document.getElementById('sum-expense').textContent = formatCurrency(expense);
  const balanceEl = document.getElementById('sum-balance');
  balanceEl.textContent = formatCurrency(balance);
  balanceEl.style.color = balance < 0 ? 'var(--expense)' : 'var(--income)';
}

function isEntryFilterActive() {
  const f = state.entryFilters;
  return !!(f.text || f.dateFrom || f.dateTo || f.categoryGroup !== 'all' || f.category !== 'all' || f.account !== 'all' || f.label !== 'all');
}

/* Durchsucht Notiz, Label, Kategorie-/Überweisungsbezeichnung und Konto
   als einen einzigen Text, statt für jedes Feld einen eigenen Filter
   zu verlangen. */
function entryMatchesSearchText(e, query) {
  const accountNames = e.type === 'transfer'
    ? `${getAccountName(e.fromAccount)} ${getAccountName(e.toAccount)}`
    : (e.account ? getAccountName(e.account) : '');
  const haystack = [e.note, e.label, getEntryCategoryLabel(e), accountNames, e.split ? `geteilt ${PARTNER}` : '']
    .filter(Boolean).join(' ').toLowerCase();
  return haystack.includes(query);
}

function getFilteredEntries(monthEntries) {
  if (!isEntryFilterActive()) return monthEntries;
  const f = state.entryFilters;
  const query = f.text.trim().toLowerCase();
  return data.entries
    .filter(e => {
      if (query && !entryMatchesSearchText(e, query)) return false;
      if (f.dateFrom && e.date < f.dateFrom) return false;
      if (f.dateTo && e.date > f.dateTo) return false;
      if (f.categoryGroup !== 'all') {
        const found = e.type === 'expense' ? findCategory(e.category) : null;
        if (!found || found.group.id !== f.categoryGroup) return false;
      }
      if (f.category !== 'all' && e.category !== f.category) return false;
      if (f.account !== 'all') {
        const matchesAccount = e.type === 'transfer'
          ? (e.fromAccount === f.account || e.toAccount === f.account)
          : e.account === f.account;
        if (!matchesAccount) return false;
      }
      if (f.label !== 'all' && (e.label || '') !== f.label) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

function populateEntryFilters() {
  const groupSelect = document.getElementById('filter-category-group');
  const prevGroup = groupSelect.value || 'all';
  groupSelect.innerHTML = '<option value="all">Alle Gruppen</option>' +
    data.categoryGroups.map(g => `<option value="${g.id}">${escapeHtml(g.name)}</option>`).join('');
  groupSelect.value = prevGroup;

  const categorySelect = document.getElementById('filter-category');
  const prevCat = categorySelect.value || 'all';
  const expenseOptions = data.categoryGroups.map(group => {
    const opts = group.categories.map(c => `<option value="${c.id}">${c.icon ? c.icon + ' ' : ''}${escapeHtml(c.name)}</option>`).join('');
    return `<optgroup label="${escapeHtml(group.name)}">${opts}</optgroup>`;
  }).join('');
  const incomeOptions = `<optgroup label="Einnahmen">${data.incomeCategories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</optgroup>`;
  categorySelect.innerHTML = `<option value="all">Alle Kategorien</option>${expenseOptions}${incomeOptions}`;
  categorySelect.value = prevCat;

  const accountSelect = document.getElementById('filter-account');
  const prevAcc = accountSelect.value || 'all';
  accountSelect.innerHTML = '<option value="all">Alle Konten</option>' +
    data.accounts.map(a => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('');
  accountSelect.value = prevAcc;

  const labelSelect = document.getElementById('filter-label');
  const prevLabel = labelSelect.value || 'all';
  const labels = Array.from(new Set(data.entries.map(e => e.label).filter(Boolean))).sort();
  labelSelect.innerHTML = '<option value="all">Alle Labels</option>' +
    labels.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('');
  labelSelect.value = prevLabel;
}

function updateFilterToggle() {
  const f = state.entryFilters;
  const count = [f.dateFrom, f.dateTo, f.categoryGroup !== 'all', f.category !== 'all', f.account !== 'all', f.label !== 'all']
    .filter(Boolean).length;
  const badge = document.getElementById('filter-count-badge');
  badge.textContent = count;
  badge.classList.toggle('hidden', count === 0);
}

function toggleEntryFilterPanel() {
  const panel = document.getElementById('entry-filters');
  const open = panel.classList.toggle('hidden') === false;
  document.getElementById('btn-toggle-filters').setAttribute('aria-expanded', String(open));
}

function readEntryFiltersFromInputs() {
  state.entryFilters = {
    text: document.getElementById('filter-text').value,
    dateFrom: document.getElementById('filter-date-from').value,
    dateTo: document.getElementById('filter-date-to').value,
    categoryGroup: document.getElementById('filter-category-group').value,
    category: document.getElementById('filter-category').value,
    account: document.getElementById('filter-account').value,
    label: document.getElementById('filter-label').value
  };
  updateFilterToggle();
  render();
}

function clearEntryFilters() {
  document.getElementById('filter-text').value = '';
  document.getElementById('filter-date-from').value = '';
  document.getElementById('filter-date-to').value = '';
  document.getElementById('filter-category-group').value = 'all';
  document.getElementById('filter-category').value = 'all';
  document.getElementById('filter-account').value = 'all';
  document.getElementById('filter-label').value = 'all';
  state.entryFilters = { text: '', dateFrom: '', dateTo: '', categoryGroup: 'all', category: 'all', account: 'all', label: 'all' };
  updateFilterToggle();
  render();
}

function renderFilterGroupSum(entries) {
  const el = document.getElementById('filter-group-sum');
  const groupId = state.entryFilters.categoryGroup;
  if (groupId === 'all') {
    el.classList.add('hidden');
    return;
  }
  const group = data.categoryGroups.find(g => g.id === groupId);
  const groupName = group ? group.name : 'Gruppe';
  // getFilteredEntries lässt bei aktivem Gruppenfilter nur Ausgaben dieser
  // Gruppe durch, daher genügt eine einfache Summe.
  const sum = entries.reduce((s, e) => s + e.amount, 0);
  el.textContent = `Summe "${groupName}": ${formatCurrency(sum)} (${entries.length} ${entries.length === 1 ? 'Eintrag' : 'Einträge'})`;
  el.classList.remove('hidden');
}

function renderEntries(entries) {
  renderFilterGroupSum(entries);
  const container = document.getElementById('entries-list');
  if (entries.length === 0) {
    const message = isEntryFilterActive() ? 'Keine Einträge gefunden.' : 'Keine Einträge in diesem Monat.';
    container.innerHTML = `<p class="empty-hint">${message}</p>`;
    return;
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  // Einträge kommen nach Datum sortiert an, daher liegen Einträge derselben
  // Woche immer direkt hintereinander.
  // Die aktuelle Woche startet aufgeklappt, alle anderen eingeklappt.
  const currentWeekKey = getIsoWeekInfo(todayStr).key;
  const weeks = [];
  entries.forEach(e => {
    const info = getIsoWeekInfo(e.date);
    const last = weeks[weeks.length - 1];
    if (last && last.info.key === info.key) last.entries.push(e);
    else weeks.push({ info, entries: [e] });
  });

  container.innerHTML = weeks.map(({ info, entries: weekEntries }) => {
    const collapsed = !(state.weekOverrides.get(info.key) ?? info.key === currentWeekKey);
    return `
      <div class="entry-week${collapsed ? ' collapsed' : ''}" data-week="${info.key}">
        ${renderWeekHeader(info, weekEntries, collapsed)}
        <div class="entry-week-body">${weekEntries.map(e => renderEntryRow(e, todayStr)).join('')}</div>
      </div>`;
  }).join('');

  container.querySelectorAll('.entry-week-header').forEach(header => {
    header.addEventListener('click', () => {
      const week = header.closest('.entry-week');
      const key = week.dataset.week;
      const collapsed = !week.classList.contains('collapsed');
      state.weekOverrides.set(key, !collapsed);
      week.classList.toggle('collapsed', collapsed);
      header.setAttribute('aria-expanded', String(!collapsed));
    });
  });

  container.querySelectorAll('.entry-row').forEach(row => {
    row.addEventListener('click', () => {
      openEntryByType(row.dataset.id, row.dataset.type);
    });
  });
}

/* ISO-Woche: beginnt am Montag, KW 1 ist die Woche mit dem ersten
   Donnerstag des Jahres. In UTC gerechnet, damit Sommerzeitwechsel die
   Tagesdifferenzen nicht verfälschen. */
function getIsoWeekInfo(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const thursday = new Date(monday);
  thursday.setUTCDate(monday.getUTCDate() + 3);
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  const week = Math.floor((thursday - yearStart) / 86400000 / 7) + 1;
  return { key: monday.toISOString().slice(0, 10), week, monday, sunday };
}

function renderWeekHeader(info, weekEntries, collapsed) {
  const fmt = dt => `${String(dt.getUTCDate()).padStart(2, '0')}.${String(dt.getUTCMonth() + 1).padStart(2, '0')}.`;
  const expense = weekEntries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const income = weekEntries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const incomeSum = income > 0 ? `<span class="entry-week-income">+ ${formatCurrency(income)}</span>` : '';
  const expenseSum = expense > 0 ? `<span class="entry-week-expense">− ${formatCurrency(expense)}</span>` : '';
  return `
    <button type="button" class="entry-week-header" aria-expanded="${!collapsed}">
      <span class="entry-week-left">
        <span class="entry-week-title">
          <svg class="entry-week-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          KW ${info.week} <span class="entry-week-range">${fmt(info.monday)}–${fmt(info.sunday)}</span>
        </span>
        ${incomeSum}
      </span>
      ${expenseSum}
    </button>`;
}

function renderEntryRow(e, todayStr) {
  const d = new Date(e.date + 'T00:00:00');
  const dateStr = dateFmt.format(d);
  const accountName = e.account ? getAccountName(e.account) : null;
  const splitInfo = e.split ? `${e.split.paidBy === 'partner' ? `${PARTNER} zahlte` : 'Total'} ${formatAmountCompact(e.split.total)}, geteilt` : null;
  const metaParts = [accountName, splitInfo, e.note].filter(Boolean).map(escapeHtml);
  const meta = metaParts.join(' · ');
  const isIncoming = e.type === 'income' || ((e.type === 'settlement' || e.type === 'adjustment') && e.direction === 'in');
  const sign = isIncoming ? '+' : e.type === 'transfer' ? '⇄' : '−';
  const labelTag = e.label ? `<span class="entry-label-tag">${escapeHtml(e.label)}</span>` : '';
  const recurringBadge = e.recurringId ? `<span class="entry-recurring-badge" title="Wiederkehrende Buchung">↻</span>` : '';
  const isPending = e.date > todayStr;
  const pendingBadge = isPending ? `<span class="entry-pending-badge" title="Noch nicht verbucht">geplant</span>` : '';
  const icon = e.type === 'expense' ? getCategoryIcon(e.category) : e.type === 'transfer' ? '🔁' : e.type === 'settlement' ? '🤝' : e.type === 'adjustment' ? '⚖️' : '💰';
  const iconEl = `<span class="entry-icon${e.type === 'income' ? ' income' : ''}">${icon || '📦'}</span>`;
  return `
    <div class="entry-row${isPending ? ' entry-row-pending' : ''}" data-id="${e.id}" data-type="${e.type}">
      ${iconEl}
      <div class="entry-main">
        <span class="entry-category-row">
          <span class="entry-date">${dateStr} ·</span>
          <span class="entry-category">${escapeHtml(getEntryCategoryLabel(e))}</span>
          ${labelTag}
          ${recurringBadge}
          ${pendingBadge}
        </span>
        <span class="entry-meta">${meta}</span>
      </div>
      <span class="entry-amount ${e.type}">${sign} ${formatAmountCompact(e.amount)}</span>
    </div>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const ACCOUNT_TYPE_ICONS = {
  'Lohnkonto': '💼',
  'Sparkonto': '🏦',
  'Kreditkarte': '💳',
  'Bargeld': '💵',
  'Krypto': '🪙',
  'Investment': '📈',
  'Sonstiges': '📁'
};

function getAccountTypeIcon(type) {
  return ACCOUNT_TYPE_ICONS[type] || '📁';
}

function renderAccountBalancesPanel() {
  const container = document.getElementById('account-balances-list');
  if (data.accounts.length === 0) {
    container.innerHTML = '<p class="empty-hint">Keine Konten angelegt.</p>';
    return;
  }

  const items = data.accounts.map(a => {
    const current = getAccountCurrentBalance(a.id);
    return `
    <div class="account-balance-item">
      <span class="account-balance-icon">${getAccountTypeIcon(a.type)}</span>
      <span class="account-balance-name">${escapeHtml(a.name)}</span>
      <span class="account-balance-amount" style="color:${current < 0 ? 'var(--expense)' : 'var(--text)'}">${formatCurrency(current)}</span>
    </div>`;
  }).join('');

  const total = data.accounts.reduce((s, a) => s + getAccountCurrentBalance(a.id), 0);
  const totalRow = `
    <div class="account-balance-total">
      <span>Total</span>
      <span style="color:${total < 0 ? 'var(--expense)' : 'var(--accent)'}">${formatCurrency(total)}</span>
    </div>`;

  container.innerHTML = items + totalRow;
}

function renderHero(entries) {
  const container = document.getElementById('overview-hero');
  const income = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const expense = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const saldo = income - expense;
  container.classList.toggle('negative', saldo < 0);

  let progress = '';
  if (income > 0) {
    const spentPct = (expense / income) * 100;
    // % Gewinn/Verlust = Saldo im Verhältnis zu den Einnahmen des Monats
    // (klassische Sparquote). Ohne Einnahmen lässt sich das nicht sinnvoll
    // ausdrücken, daher entfällt der Balken dann.
    const saldoPct = (saldo / income) * 100;
    const sign = saldo >= 0 ? '+' : '−';
    const saldoPctText = `${sign}${Math.abs(saldoPct).toFixed(1).replace('.', ',')} % Saldo`;
    progress = `
      <div class="hero-bar"><i style="width:${Math.min(spentPct, 100).toFixed(1)}%"></i></div>
      <div class="hero-bar-caption">
        <span>${Math.round(spentPct)} % der Einnahmen ausgegeben</span>
        <span>${saldoPctText}</span>
      </div>`;
  } else {
    progress = `<div class="hero-bar-caption"><span>${expense > 0 ? 'Keine Einnahmen in diesem Monat' : 'Keine Einträge in diesem Monat'}</span></div>`;
  }

  container.innerHTML = `
    <span class="hero-label">Saldo diesen Monat</span>
    <div class="hero-value">${formatCurrency(saldo)}</div>
    ${progress}
    <div class="hero-split">
      <div class="hero-chip"><span class="hero-chip-label">↑ Einnahmen</span><strong>${formatCurrency(income)}</strong></div>
      <div class="hero-chip"><span class="hero-chip-label">↓ Ausgaben</span><strong>${formatCurrency(expense)}</strong></div>
    </div>`;
}

function getAccountBalanceUpTo(account, cutoffDate) {
  return data.entries.reduce((s, e) => (e.date > cutoffDate ? s : s + getEntryAccountDelta(e, account.id)), account.balance);
}

/* Heutiger Stand plus alles, was bis Monatsende noch geplant ist. Nur für den
   laufenden Monat sinnvoll, deshalb sonst ausgeblendet. */
function renderMonthForecast(entries) {
  const now = new Date();
  const isCurrentMonth = state.year === now.getFullYear() && state.month === now.getMonth();
  document.getElementById('month-forecast-panel').classList.toggle('hidden', !isCurrentMonth);
  if (!isCurrentMonth) return;

  const key = monthKey(state.year, state.month);
  const todayStr = `${key}-${String(now.getDate()).padStart(2, '0')}`;
  const lastDay = daysInMonth(state.year, state.month);
  const endStr = `${key}-${String(lastDay).padStart(2, '0')}`;
  const endLabel = `${lastDay}.${String(state.month + 1).padStart(2, '0')}.`;

  const planned = entries.filter(e => e.date > todayStr);
  // Bei geteilten Ausgaben zählt hier, was wirklich vom Konto abgeht.
  const sumOf = type => planned.filter(e => e.type === type).reduce((s, e) => s + getEntryAccountDelta(e, e.account), 0);
  const plannedIncome = sumOf('income');
  const plannedExpense = -sumOf('expense');
  const plannedSettlement = sumOf('settlement');
  const accounts = data.accounts.map(a => ({
    name: a.name,
    today: getAccountBalanceUpTo(a, todayStr),
    end: getAccountBalanceUpTo(a, endStr)
  }));
  const today = accounts.reduce((s, a) => s + a.today, 0);
  const end = accounts.reduce((s, a) => s + a.end, 0);

  // Geplante Ausgaben sind in "spent" schon enthalten und zählen nicht doppelt.
  const openBudget = getAllCategoriesFlat().reduce((sum, cat) => {
    const spent = entries.filter(e => e.type === 'expense' && e.category === cat.id).reduce((s, e) => s + e.amount, 0);
    const available = getBudget(cat.id, state.year, state.month) + getRolloverForMonth(cat.id, state.year, state.month);
    return sum + Math.max(available - spent, 0);
  }, 0);

  const cls = v => (v < -0.005 ? ' negative' : '');
  const row = (label, value, valueClass) => `<div class="forecast-line"><span>${label}</span><span class="${valueClass || ''}">${value}</span></div>`;
  const changed = accounts.filter(a => Math.abs(a.end - a.today) > 0.005 || a.end < -0.005);

  document.getElementById('month-forecast').innerHTML = `
    <div class="forecast-main">
      <span>Voraussichtlich am ${endLabel}</span>
      <strong class="forecast-end${cls(end)}">${formatCurrency(end)}</strong>
    </div>
    ${row('Stand heute, alle Konten', formatCurrency(today))}
    ${plannedIncome > 0 ? row('Noch geplante Einnahmen', `+ ${formatCurrency(plannedIncome)}`, 'forecast-plus') : ''}
    ${plannedExpense > 0 ? row('Noch geplante Ausgaben', `− ${formatCurrency(plannedExpense)}`) : ''}
    ${Math.abs(plannedSettlement) > 0.005 ? row(`Geplante Zahlungen ${PARTNER}`, `${plannedSettlement > 0 ? '+' : '−'} ${formatCurrency(Math.abs(plannedSettlement))}`) : ''}
    ${planned.length === 0 ? '<p class="forecast-note">Bis Monatsende sind keine weiteren Buchungen geplant.</p>' : ''}
    ${openBudget > 0.005 ? `<p class="forecast-note">Brauchst du auch dein restliches Budget von ${formatCurrency(openBudget)} auf, bleiben <strong class="forecast-worst${cls(end - openBudget)}">${formatCurrency(end - openBudget)}</strong>.</p>` : ''}
    ${accounts.length > 1 && changed.length ? `<div class="forecast-accounts">${changed.map(a =>
      row(escapeHtml(a.name), `${formatAmountCompact(a.today)} → <strong class="${cls(a.end).trim()}">${formatAmountCompact(a.end)}</strong>`)).join('')}</div>` : ''}`;
}

/* Zeigt die Kategorien mit gesetztem Budget, die am stärksten ausgeschöpft
   sind (überzogene zuerst), damit die Übersicht zeigt, wo es eng wird. */
function renderBudgetStatusPanel(entries) {
  const container = document.getElementById('budget-status-list');
  const rows = getAllCategoriesFlat().map(cat => {
    const spent = entries.filter(e => e.type === 'expense' && e.category === cat.id).reduce((s, e) => s + e.amount, 0);
    const available = getBudget(cat.id, state.year, state.month) + getRolloverForMonth(cat.id, state.year, state.month);
    return { cat, spent, available, remaining: available - spent, used: available > 0 ? spent / available : 0 };
  }).filter(r => r.available > 0);

  if (rows.length === 0) {
    container.innerHTML = '<p class="empty-hint">Noch kein Budget festgelegt.</p>';
    return;
  }

  const MAX_ROWS = 5;
  const shown = rows.sort((a, b) => b.used - a.used).slice(0, MAX_ROWS);
  const items = shown.map(r => {
    const overspent = r.remaining < 0;
    const usedUp = !overspent && Math.abs(r.remaining) < 0.005;
    const pillClass = overspent ? ' over' : usedUp ? ' used-up' : '';
    const pct = Math.min(r.spent / r.available, 1) * 100;
    const icon = r.cat.icon ? `${r.cat.icon} ` : '';
    return `
      <div class="status-row">
        <div class="status-line">
          <span class="status-name">${icon}${escapeHtml(r.cat.name)}</span>
          <span class="status-pill${pillClass}">${formatCurrency(r.remaining)}</span>
        </div>
        <div class="status-track"><i class="${overspent ? 'over' : ''}" style="width:${pct.toFixed(1)}%"></i></div>
        <div class="status-sub">
          <span>${formatAmountCompact(r.spent)} von ${formatAmountCompact(r.available)}</span>
          <span>${overspent ? 'überzogen' : Math.round(pct) + ' %'}</span>
        </div>
      </div>`;
  }).join('');
  const more = rows.length > MAX_ROWS ? `<p class="status-more">+ ${rows.length - MAX_ROWS} weitere im Budget</p>` : '';
  container.innerHTML = items + more;
}

function buildBarListHtml(items) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const maxValue = Math.max(...items.map(i => i.value), 1);

  const rows = items.map((item, i) => {
    const color = CHART_COLORS[i % CHART_COLORS.length];
    const share = total > 0 ? (item.value / total) * 100 : 0;
    const widthPct = Math.max((item.value / maxValue) * 100, 2);
    return `
      <div class="bar-list-row">
        <div class="bar-list-top">
          <span class="bar-list-name">${escapeHtml(item.name)}</span>
          <span class="bar-list-value">${formatCurrency(item.value)} <span class="bar-list-share">${share.toFixed(1).replace('.', ',')} %</span></span>
        </div>
        <div class="bar-list-track">
          <div class="bar-list-fill" style="width:${widthPct}%;background:${color}"></div>
        </div>
      </div>`;
  }).join('');

  return `<div class="bar-list">${rows}</div>`;
}

function renderChart(entries) {
  const container = document.getElementById('chart-container');
  const expenses = entries.filter(e => e.type === 'expense');

  if (expenses.length === 0) {
    container.innerHTML = '<p class="empty-hint">Keine Ausgaben in diesem Monat.</p>';
    return;
  }

  const totals = {};
  expenses.forEach(e => {
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });

  const items = Object.entries(totals)
    .map(([categoryId, value]) => ({ categoryId, name: getCategoryDisplayName(categoryId), value }))
    .sort((a, b) => b.value - a.value);

  container.innerHTML = buildBarListHtml(items);
}

function getTotalBudgetForCurrentMonth() {
  return data.categoryGroups.reduce((groupSum, group) => {
    return groupSum + group.categories.reduce((catSum, cat) => catSum + getBudget(cat.id, state.year, state.month), 0);
  }, 0);
}

function getIncomeForMonth(year, month) {
  return data.entries
    .filter(e => e.type === 'income')
    .filter(e => {
      const d = new Date(e.date + 'T00:00:00');
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .reduce((s, e) => s + e.amount, 0);
}

function renderBudgetView() {
  const container = document.getElementById('budget-groups');
  const entries = getEntriesForCurrentMonth().filter(e => e.type === 'expense');

  const totalBudgeted = getTotalBudgetForCurrentMonth();
  document.getElementById('budget-total').textContent = formatCurrency(totalBudgeted);

  const prevDate = new Date(state.year, state.month - 1, 1);
  const prevIncome = getIncomeForMonth(prevDate.getFullYear(), prevDate.getMonth());
  const remainingToAssign = prevIncome - totalBudgeted;
  const remainingEl = document.getElementById('budget-remaining-to-assign');
  remainingEl.textContent = formatCurrency(remainingToAssign);
  remainingEl.classList.toggle('negative', remainingToAssign < 0);
  document.getElementById('budget-remaining-to-assign-hint').textContent =
    `Basis: Einnahmen ${monthOnlyFmt.format(prevDate).replace(/^./, c => c.toUpperCase())} (${formatCurrency(prevIncome)})`;

  document.getElementById('budget-reset-note').classList.toggle('hidden', !isBudgetReset(monthKey(state.year, state.month)));

  container.innerHTML = data.categoryGroups.map(group => renderGroupHtml(group, entries)).join('');

  container.querySelectorAll('[data-toggle-group]').forEach(btn => {
    btn.addEventListener('click', () => toggleGroupCollapsed(btn.dataset.toggleGroup));
  });
  container.querySelectorAll('[data-delete-group]').forEach(btn => {
    btn.addEventListener('click', () => deleteGroup(btn.dataset.deleteGroup));
  });
  container.querySelectorAll('[data-delete-cat]').forEach(btn => {
    btn.addEventListener('click', () => deleteCategoryFromGroup(btn.dataset.deleteCat));
  });
  container.querySelectorAll('[data-add-category-to]').forEach(btn => {
    btn.addEventListener('click', () => {
      const groupId = btn.dataset.addCategoryTo;
      const input = container.querySelector(`.new-cat-input[data-group-id="${groupId}"]`);
      addCategoryToGroup(groupId, input.value);
      input.value = '';
    });
  });
  container.querySelectorAll('.new-cat-input').forEach(input => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCategoryToGroup(input.dataset.groupId, input.value);
        input.value = '';
      }
    });
  });
  container.querySelectorAll('[data-rename-group]').forEach(el => {
    el.addEventListener('click', () => startInlineEdit(el, (newName) => renameGroup(el.dataset.renameGroup, newName)));
  });
  container.querySelectorAll('[data-rename-cat]').forEach(el => {
    el.addEventListener('click', () => startInlineEdit(el, (newName) => renameCategory(el.dataset.renameCat, newName)));
  });
  container.querySelectorAll('[data-edit-budget]').forEach(el => {
    el.addEventListener('click', () => startInlineBudgetEdit(el, el.dataset.editBudget));
  });
  container.querySelectorAll('[data-edit-icon]').forEach(el => {
    el.addEventListener('click', () => openIconPicker(el.dataset.editIcon));
  });
  container.querySelectorAll('[data-transfer-target]').forEach(btn => {
    btn.addEventListener('click', () => openTransferModal(btn.dataset.transferTarget));
  });
}

function getGroupBudgetTotal(group) {
  return group.categories.reduce((s, cat) => s + getBudget(cat.id, state.year, state.month), 0);
}

function renderGroupHtml(group, entries) {
  const rows = group.categories.map(cat => renderCategoryRowHtml(cat, entries)).join('');
  const groupTotal = getGroupBudgetTotal(group);
  return `
    <div class="budget-group" data-group-id="${group.id}">
      <div class="budget-group-header">
        <button type="button" class="chevron-btn" data-toggle-group="${group.id}" aria-label="Gruppe auf-/zuklappen">${group.collapsed ? '›' : '⌄'}</button>
        <span class="budget-group-name" data-rename-group="${group.id}">${escapeHtml(group.name)}</span>
        <span class="budget-group-total">${formatCurrency(groupTotal)}</span>
        <button type="button" class="icon-btn small" data-delete-group="${group.id}" aria-label="Gruppe löschen">✕</button>
      </div>
      <div class="budget-group-body ${group.collapsed ? 'hidden' : ''}">
        ${rows || '<p class="empty-hint">Keine Kategorien in dieser Gruppe.</p>'}
        <div class="budget-add-category">
          <input type="text" class="new-cat-input" data-group-id="${group.id}" placeholder="Neue Kategorie">
          <button type="button" class="btn-secondary" data-add-category-to="${group.id}">+ Kategorie</button>
        </div>
      </div>
    </div>`;
}

function renderCategoryRowHtml(cat, entries) {
  const spent = entries.filter(e => e.category === cat.id).reduce((s, e) => s + e.amount, 0);
  const budget = getBudget(cat.id, state.year, state.month);
  const rollover = getRolloverForMonth(cat.id, state.year, state.month);
  const available = budget + rollover;
  const remaining = available - spent;
  const overspent = remaining < 0;
  const pct = available > 0 ? Math.min(spent / available, 1) * 100 : (spent > 0 ? 100 : 0);
  const remainingPct = available > 0 ? Math.max(remaining / available, 0) * 100 : 0;
  const remainingPctDisplay = available === 0 ? '–' : `${Math.round(remainingPct)} %`;

  const rolloverNote = rollover > 0
    ? `<div class="budget-cat-rollover">+ ${formatCurrency(rollover)} aus Vormonat übertragen</div>`
    : '';

  let remainingLine = '';
  if (available !== 0 || spent !== 0) {
    const label = overspent ? 'Überzogen um' : 'Verfügbar';
    const stateClass = overspent ? ' overspent' : Math.abs(remaining) < 0.005 ? ' used-up' : '';
    remainingLine = `
      <span class="budget-cat-remaining${stateClass}">
        <span class="budget-cat-remaining-label">${label}</span>
        <strong>${formatCurrency(Math.abs(remaining))}</strong>
      </span>`;
  }

  const spentLine = spent > 0
    ? `<div class="budget-cat-status">${formatCurrency(spent)} von ${formatCurrency(available)} ausgegeben</div>`
    : '';

  const transferButton = overspent
    ? `<button type="button" class="budget-cat-transfer-btn" data-transfer-target="${cat.id}">Geld umlagern</button>`
    : '';

  const iconDisplay = cat.icon || '+';
  const iconClass = cat.icon ? 'budget-cat-icon' : 'budget-cat-icon empty';

  return `
    <div class="budget-cat-row" data-cat-id="${cat.id}">
      <div class="budget-cat-top">
        <span class="${iconClass}" data-edit-icon="${cat.id}" title="Icon wählen">${iconDisplay}</span>
        <div class="budget-cat-title">
          <span class="budget-cat-name" data-rename-cat="${cat.id}">${escapeHtml(cat.name)}</span>
        </div>
        <span class="budget-cat-amount" data-edit-budget="${cat.id}" title="Monatliches Budget bearbeiten">${formatCurrency(budget)}</span>
        <button type="button" class="icon-btn small" data-delete-cat="${cat.id}" aria-label="Kategorie löschen">✕</button>
      </div>
      ${remainingLine}
      <div class="budget-bar-row">
        <div class="budget-bar-track">
          <div class="budget-bar-fill ${overspent ? 'overspent' : ''}" style="width:${pct}%"></div>
        </div>
        <span class="budget-bar-percent ${overspent ? 'overspent' : ''}" title="Noch verfügbar in %">${remainingPctDisplay}</span>
      </div>
      ${rolloverNote}
      ${spentLine}
      ${transferButton}
    </div>`;
}

function rerenderActiveView() {
  if (state.view === 'budget') renderBudgetView();
  else if (state.view === 'accounts') renderAccountsView();
  else if (state.view === 'depot') renderDepotView();
  else if (state.view === 'forecast') renderForecastView();
}

function getAllCategoriesFlat() {
  return data.categoryGroups.flatMap(group => group.categories);
}

function openTransferModal(targetCategoryId) {
  const found = findCategory(targetCategoryId);
  if (!found) return;

  const shortfall = Math.max(-getCategoryRemainingForMonth(targetCategoryId, state.year, state.month), 0);

  document.getElementById('transfer-target-info').textContent =
    `Fehlbetrag in ${getCategoryDisplayName(targetCategoryId)}: ${formatCurrency(shortfall)}`;

  const sourceSelect = document.getElementById('transfer-source');
  const otherCats = getAllCategoriesFlat().filter(c => c.id !== targetCategoryId);
  sourceSelect.innerHTML = otherCats.map(c => {
    const catRemaining = getCategoryRemainingForMonth(c.id, state.year, state.month);
    const icon = c.icon ? c.icon + ' ' : '';
    return `<option value="${c.id}">${icon}${escapeHtml(c.name)} (verfügbar: ${formatCurrency(catRemaining)})</option>`;
  }).join('');

  document.getElementById('transfer-form').dataset.target = targetCategoryId;
  document.getElementById('transfer-error').textContent = '';
  updateTransferAmountLimit(shortfall);

  openModal('transfer-modal');
}

function updateTransferAmountLimit(preferredAmount) {
  const sourceCategoryId = document.getElementById('transfer-source').value;
  if (!sourceCategoryId) return;
  const sourceRemaining = Math.max(getCategoryRemainingForMonth(sourceCategoryId, state.year, state.month), 0);

  const amountInput = document.getElementById('transfer-amount');
  amountInput.max = sourceRemaining.toFixed(2);

  const desired = preferredAmount !== undefined ? preferredAmount : parseFloat(amountInput.value) || 0;
  const clamped = Math.min(desired, sourceRemaining);
  amountInput.value = clamped > 0 ? clamped.toFixed(2) : '';

  document.getElementById('transfer-error').textContent = sourceRemaining <= 0
    ? 'Diese Kategorie hat aktuell nichts zum Umlagern verfügbar.'
    : '';
}

function handleTransferSubmit(e) {
  e.preventDefault();
  const targetCategoryId = document.getElementById('transfer-form').dataset.target;
  const sourceCategoryId = document.getElementById('transfer-source').value;
  const amount = parseFloat(document.getElementById('transfer-amount').value);
  const errorEl = document.getElementById('transfer-error');

  if (!amount || amount <= 0 || !sourceCategoryId || sourceCategoryId === targetCategoryId) return;

  const sourceRemaining = getCategoryRemainingForMonth(sourceCategoryId, state.year, state.month);
  if (amount > sourceRemaining + 0.001) {
    errorEl.textContent = `Nur ${formatCurrency(Math.max(sourceRemaining, 0))} von "${getCategoryName(sourceCategoryId)}" verfügbar.`;
    return;
  }

  const sourceName = getCategoryName(sourceCategoryId);
  const targetName = getCategoryName(targetCategoryId);

  mutate(`${formatCurrency(amount)} von "${sourceName}" zu "${targetName}" umgelagert`, () => {
    const sourceBudget = getBudget(sourceCategoryId, state.year, state.month);
    const targetBudget = getBudget(targetCategoryId, state.year, state.month);
    setBudget(sourceCategoryId, state.year, state.month, sourceBudget - amount);
    setBudget(targetCategoryId, state.year, state.month, targetBudget + amount);
  });

  closeModal('transfer-modal');
}

function startInlineEdit(el, onCommit, datalistId) {
  const original = el.textContent;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'inline-edit-input';
  input.value = original;
  if (datalistId) input.setAttribute('list', datalistId);
  el.replaceWith(input);
  input.focus();
  input.select();

  let committed = false;
  const commit = () => {
    if (committed) return;
    committed = true;
    const newValue = input.value.trim();
    if (newValue && newValue !== original) {
      onCommit(newValue);
    } else {
      rerenderActiveView();
    }
  };

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
    if (e.key === 'Escape') { committed = true; rerenderActiveView(); }
  });
}

function startInlineBudgetEdit(el, categoryId) {
  const current = getBudget(categoryId, state.year, state.month);
  const input = document.createElement('input');
  input.type = 'number';
  input.step = '0.01';
  input.min = '0';
  input.className = 'inline-edit-input';
  input.style.width = '90px';
  input.value = current || '';
  el.replaceWith(input);
  input.focus();
  input.select();

  let committed = false;
  const commit = () => {
    if (committed) return;
    committed = true;
    const newValue = parseFloat(input.value) || 0;
    if (newValue !== current) {
      const name = getCategoryName(categoryId);
      mutate(`Budget für "${name}" auf ${formatCurrency(newValue)} gesetzt`, () => {
        setBudget(categoryId, state.year, state.month, newValue);
      });
    } else {
      renderBudgetView();
    }
  };

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
    if (e.key === 'Escape') { committed = true; renderBudgetView(); }
  });
}

function toggleGroupCollapsed(groupId) {
  const group = data.categoryGroups.find(g => g.id === groupId);
  if (!group) return;
  group.collapsed = !group.collapsed;
  saveData();
  renderBudgetView();
}

function deleteGroup(groupId) {
  const group = data.categoryGroups.find(g => g.id === groupId);
  if (!group) return;
  mutate(`Gruppe "${group.name}" gelöscht`, () => {
    data.categoryGroups = data.categoryGroups.filter(g => g.id !== groupId);
  });
}

function deleteCategoryFromGroup(categoryId) {
  const found = findCategory(categoryId);
  if (!found) return;
  mutate(`Kategorie "${found.category.name}" gelöscht`, () => {
    found.group.categories = found.group.categories.filter(c => c.id !== categoryId);
  });
}

function addCategoryToGroup(groupId, name) {
  name = name.trim();
  if (!name) return;
  const group = data.categoryGroups.find(g => g.id === groupId);
  if (!group) return;
  mutate(`Kategorie "${name}" hinzugefügt`, () => {
    group.categories.push({ id: uid(), name });
  });
}

function renameGroup(groupId, newName) {
  const group = data.categoryGroups.find(g => g.id === groupId);
  if (!group) return;
  const oldName = group.name;
  mutate(`Gruppe "${oldName}" umbenannt in "${newName}"`, () => {
    group.name = newName;
  });
}

function renameCategory(categoryId, newName) {
  const found = findCategory(categoryId);
  if (!found) return;
  const oldName = found.category.name;
  mutate(`Kategorie "${oldName}" umbenannt in "${newName}"`, () => {
    found.category.name = newName;
  });
}

function setCategoryIcon(categoryId, icon) {
  const found = findCategory(categoryId);
  if (!found) return;
  mutate(`Icon für "${found.category.name}" geändert`, () => {
    if (icon) found.category.icon = icon;
    else delete found.category.icon;
  });
}

let iconPickerTargetId = null;

function openIconPicker(categoryId) {
  iconPickerTargetId = categoryId;
  const found = findCategory(categoryId);
  const current = found && found.category.icon ? found.category.icon : '';
  const grid = document.getElementById('icon-picker-grid');
  grid.innerHTML = ICON_OPTIONS.map(icon =>
    `<button type="button" class="icon-option ${icon === current ? 'selected' : ''}" data-icon="${icon}">${icon}</button>`
  ).join('');
  grid.querySelectorAll('.icon-option').forEach(btn => {
    btn.addEventListener('click', () => {
      setCategoryIcon(iconPickerTargetId, btn.dataset.icon);
      closeModal('icon-picker-modal');
    });
  });
  openModal('icon-picker-modal');
}

function addNewGroup() {
  const input = document.getElementById('new-group-name');
  const name = input.value.trim();
  if (!name) return;
  mutate(`Gruppe "${name}" hinzugefügt`, () => {
    data.categoryGroups.push({ id: uid(), name, collapsed: false, categories: [] });
  });
  input.value = '';
}

function renderAccountsView() {
  const total = data.accounts.reduce((s, a) => s + getAccountCurrentBalance(a.id), 0);
  const totalEl = document.getElementById('accounts-total');
  totalEl.textContent = formatCurrency(total);
  totalEl.style.color = total < 0 ? 'var(--expense)' : 'var(--accent)';

  const container = document.getElementById('accounts-list');
  if (data.accounts.length === 0) {
    container.innerHTML = '<p class="empty-hint">Noch keine Konten angelegt.</p>';
    return;
  }

  container.innerHTML = data.accounts.map((a, idx) => {
    const current = getAccountCurrentBalance(a.id);
    return `
    <div class="account-row" data-account-id="${a.id}">
      <div class="account-move-btns">
        <button type="button" class="move-btn" data-move-account="${a.id}" data-direction="-1" aria-label="Konto nach oben verschieben" ${idx === 0 ? 'disabled' : ''}>▲</button>
        <button type="button" class="move-btn" data-move-account="${a.id}" data-direction="1" aria-label="Konto nach unten verschieben" ${idx === data.accounts.length - 1 ? 'disabled' : ''}>▼</button>
      </div>
      <div class="account-info">
        <span class="account-name" data-rename-account="${a.id}">${escapeHtml(a.name)}</span>
        <div class="account-meta">
          <span class="account-type-badge" data-edit-type="${a.id}">${escapeHtml(a.type || 'Kein Typ')}</span>
          <span class="account-meta-sep">·</span>
          <span class="account-start-balance" data-edit-balance="${a.id}" title="Startguthaben bearbeiten">Start: ${formatCurrency(a.balance)}</span>
        </div>
      </div>
      <button type="button" class="account-balance ${current < 0 ? 'negative' : ''}" data-reconcile-account="${a.id}" title="Mit der Bank abgleichen">${formatCurrency(current)}</button>
      <button type="button" class="icon-btn small" data-delete-account="${a.id}" aria-label="Konto löschen" ${data.accounts.length === 1 ? 'disabled' : ''}>✕</button>
    </div>`;
  }).join('');

  container.querySelectorAll('[data-rename-account]').forEach(el => {
    el.addEventListener('click', () => startInlineEdit(el, (newName) => renameAccount(el.dataset.renameAccount, newName)));
  });
  container.querySelectorAll('[data-edit-type]').forEach(el => {
    el.addEventListener('click', () => startInlineEdit(el, (newType) => changeAccountType(el.dataset.editType, newType), 'account-type-options'));
  });
  container.querySelectorAll('[data-edit-balance]').forEach(el => {
    el.addEventListener('click', () => startInlineBalanceEdit(el, el.dataset.editBalance));
  });
  container.querySelectorAll('[data-reconcile-account]').forEach(btn => {
    btn.addEventListener('click', () => openReconcileModal(btn.dataset.reconcileAccount));
  });
  container.querySelectorAll('[data-delete-account]').forEach(btn => {
    btn.addEventListener('click', () => deleteAccount(btn.dataset.deleteAccount));
  });
  container.querySelectorAll('[data-move-account]').forEach(btn => {
    btn.addEventListener('click', () => moveAccount(btn.dataset.moveAccount, parseInt(btn.dataset.direction, 10)));
  });
}

function moveAccount(accountId, direction) {
  const idx = data.accounts.findIndex(a => a.id === accountId);
  const newIdx = idx + direction;
  if (idx === -1 || newIdx < 0 || newIdx >= data.accounts.length) return;
  const account = data.accounts[idx];
  mutate(`Konto "${account.name}" verschoben`, () => {
    data.accounts.splice(idx, 1);
    data.accounts.splice(newIdx, 0, account);
  });
}

function startInlineBalanceEdit(el, accountId) {
  const account = findAccount(accountId);
  if (!account) return;
  const current = account.balance;
  const input = document.createElement('input');
  input.type = 'number';
  input.step = '0.01';
  input.className = 'inline-edit-input';
  input.style.width = '110px';
  input.value = current;
  el.replaceWith(input);
  input.focus();
  input.select();

  let committed = false;
  const commit = () => {
    if (committed) return;
    committed = true;
    const newValue = parseFloat(input.value);
    if (!isNaN(newValue) && newValue !== current) {
      mutate(`Startguthaben "${account.name}" auf ${formatCurrency(newValue)} gesetzt`, () => {
        account.balance = newValue;
      });
    } else {
      renderAccountsView();
    }
  };

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); input.blur(); }
    if (ev.key === 'Escape') { committed = true; renderAccountsView(); }
  });
}

function renameAccount(accountId, newName) {
  const account = findAccount(accountId);
  if (!account) return;
  const oldName = account.name;
  mutate(`Konto "${oldName}" umbenannt in "${newName}"`, () => {
    account.name = newName;
  });
}

function changeAccountType(accountId, newType) {
  const account = findAccount(accountId);
  if (!account) return;
  mutate(`Kontotyp von "${account.name}" auf "${newType}" gesetzt`, () => {
    account.type = newType;
  });
}

function deleteAccount(accountId) {
  if (data.accounts.length <= 1) return;
  const account = findAccount(accountId);
  if (!account) return;

  const linkedCount = data.entries.filter(e =>
    e.account === accountId || e.fromAccount === accountId || e.toAccount === accountId
  ).length;
  const warning = linkedCount > 0
    ? linkedCount === 1
      ? ` 1 Buchung bleibt erhalten, zeigt aber "Gelöschtes Konto".`
      : ` ${linkedCount} Buchungen bleiben erhalten, zeigen aber "Gelöschtes Konto".`
    : '';
  if (!confirm(`Konto "${account.name}" wirklich löschen?${warning}`)) return;

  mutate(`Konto "${account.name}" gelöscht`, () => {
    data.accounts = data.accounts.filter(a => a.id !== accountId);
  });
}

/* ---------- Konto-zu-Konto-Überweisung ---------- */

function openAccountTransferModal(entryId) {
  if (data.accounts.length < 2) {
    alert('Für eine Überweisung werden mindestens zwei Konten benötigt.');
    return;
  }

  const form = document.getElementById('account-transfer-form');
  form.reset();
  form.dataset.entryId = entryId || '';
  document.getElementById('account-transfer-error').textContent = '';
  const deleteBtn = document.getElementById('btn-delete-account-transfer');

  populateAccountSelect('account-transfer-from');
  populateAccountSelect('account-transfer-to');

  if (entryId) {
    const entry = data.entries.find(e => e.id === entryId && e.type === 'transfer');
    if (!entry) return;
    document.getElementById('account-transfer-modal-title').textContent = 'Überweisung bearbeiten';
    document.getElementById('account-transfer-from').value = entry.fromAccount;
    document.getElementById('account-transfer-to').value = entry.toAccount;
    document.getElementById('account-transfer-amount').value = entry.amount;
    document.getElementById('account-transfer-date').value = entry.date;
    document.getElementById('account-transfer-note').value = entry.note || '';
    deleteBtn.classList.remove('hidden');
  } else {
    document.getElementById('account-transfer-modal-title').textContent = 'Konto zu Konto überweisen';
    document.getElementById('account-transfer-from').value = data.accounts[0].id;
    document.getElementById('account-transfer-to').value = data.accounts[1].id;
    document.getElementById('account-transfer-date').value = new Date().toISOString().slice(0, 10);
    deleteBtn.classList.add('hidden');
  }

  openModal('account-transfer-modal');
}

function validateAccountTransferSelection() {
  const from = document.getElementById('account-transfer-from').value;
  const to = document.getElementById('account-transfer-to').value;
  const errorEl = document.getElementById('account-transfer-error');
  const sameAccount = from && to && from === to;
  errorEl.textContent = sameAccount ? 'Von- und Nach-Konto müssen unterschiedlich sein.' : '';
  return !sameAccount;
}

function handleAccountTransferSubmit(e) {
  e.preventDefault();
  if (!validateAccountTransferSelection()) return;

  const form = document.getElementById('account-transfer-form');
  const entryId = form.dataset.entryId;
  const fromAccount = document.getElementById('account-transfer-from').value;
  const toAccount = document.getElementById('account-transfer-to').value;
  const amount = parseFloat(document.getElementById('account-transfer-amount').value);
  const date = document.getElementById('account-transfer-date').value;
  const note = document.getElementById('account-transfer-note').value.trim();

  if (!amount || amount <= 0 || !date) return;

  const fromName = getAccountName(fromAccount);
  const toName = getAccountName(toAccount);

  if (entryId) {
    mutate(`Überweisung "${fromName} → ${toName}" bearbeitet`, () => {
      const entry = data.entries.find(x => x.id === entryId);
      if (entry) Object.assign(entry, { fromAccount, toAccount, amount, date, note });
    });
  } else {
    mutate(`${formatCurrency(amount)} von "${fromName}" nach "${toName}" überwiesen`, () => {
      data.entries.push({ id: uid(), type: 'transfer', fromAccount, toAccount, amount, date, note });
    });
  }

  closeModal('account-transfer-modal');
}

function deleteCurrentAccountTransfer() {
  const form = document.getElementById('account-transfer-form');
  const entryId = form.dataset.entryId;
  if (!entryId) return;
  const entry = data.entries.find(e => e.id === entryId);
  if (!entry) return;

  mutate(`Überweisung "${getEntryCategoryLabel(entry)}" gelöscht (${formatCurrency(entry.amount)})`, () => {
    data.entries = data.entries.filter(e => e.id !== entryId);
  });
  closeModal('account-transfer-modal');
}

function addNewAccount() {
  const nameInput = document.getElementById('new-account-name');
  const typeInput = document.getElementById('new-account-type');
  const balanceInput = document.getElementById('new-account-balance');
  const name = nameInput.value.trim();
  const type = typeInput.value.trim();
  const balance = parseFloat(balanceInput.value) || 0;
  if (!name) return;

  mutate(`Konto "${name}" hinzugefügt`, () => {
    data.accounts.push({ id: uid(), name, type: type || 'Sonstiges', balance });
  });

  nameInput.value = '';
  typeInput.value = '';
  balanceInput.value = '';
}

function findDepot(depotId) {
  return data.depots.find(d => d.id === depotId) || null;
}

function findHolding(holdingId) {
  for (const depot of data.depots) {
    const holding = depot.holdings.find(h => h.id === holdingId);
    if (holding) return { depot, holding };
  }
  return null;
}

function getHoldingSales(holding) {
  return holding.sales || [];
}

/* Courtage verteuert den Kauf und schmälert den Verkaufserlös. Sie wird in
   der Handelswährung erfasst und mit demselben Kurs umgerechnet. */
function getPurchaseCostCHF(purchase) {
  return (purchase.amount + (purchase.fee || 0)) * (purchase.exchangeRate || 1);
}

function getSaleProceedsCHF(sale) {
  return (sale.amount - (sale.fee || 0)) * (sale.exchangeRate || 1);
}

function getHoldingBoughtQuantity(holding) {
  return holding.purchases.reduce((s, p) => s + p.quantity, 0);
}

function getHoldingSoldQuantity(holding) {
  return getHoldingSales(holding).reduce((s, x) => s + x.quantity, 0);
}

function getHoldingTotalQuantity(holding) {
  return getHoldingBoughtQuantity(holding) - getHoldingSoldQuantity(holding);
}

/* Durchschnittspreis-Methode: alle Käufe ergeben einen Einstandspreis pro
   Stück, der sowohl den Restbestand als auch den Gewinn je Verkauf bewertet. */
function getHoldingAvgCostPerUnitCHF(holding) {
  const bought = getHoldingBoughtQuantity(holding);
  if (bought <= 0) return 0;
  return holding.purchases.reduce((s, p) => s + getPurchaseCostCHF(p), 0) / bought;
}

function getHoldingCostBasisCHF(holding) {
  return getHoldingAvgCostPerUnitCHF(holding) * getHoldingTotalQuantity(holding);
}

function getSaleGainCHF(holding, sale) {
  return getSaleProceedsCHF(sale) - getHoldingAvgCostPerUnitCHF(holding) * sale.quantity;
}

function getHoldingRealizedGainCHF(holding) {
  return getHoldingSales(holding).reduce((s, x) => s + getSaleGainCHF(holding, x), 0);
}

function isHoldingClosed(holding) {
  return getHoldingSoldQuantity(holding) > 0 && getHoldingTotalQuantity(holding) <= 1e-9;
}

/* Ältere Positionen kennen nur einen CHF-Totalwert. Daraus wird einmalig der
   Kurs pro Stück, damit der Wert späteren Stückzahländerungen folgt. */
function ensureHoldingPrice(holding) {
  if (holding.currentValue == null || holding.currentPrice != null) return;
  const qty = getHoldingTotalQuantity(holding);
  if (!(qty > 1e-9)) return;
  const { currency, exchangeRate } = getHoldingDefaultCurrency(holding);
  holding.currentPrice = holding.currentValue / exchangeRate / qty;
  holding.currentPriceCurrency = currency;
  holding.currentPriceExchangeRate = exchangeRate;
}

/* Immer aktuelle Stückzahl × gespeicherter Kurs, damit Käufe, Verkäufe und
   Korrekturen sofort wirken. Eine ausverkaufte Position hat keinen Wert mehr. */
function getHoldingCurrentValue(holding) {
  if (isHoldingClosed(holding)) return 0;
  if (holding.currentPrice == null) return holding.currentValue || 0;
  return holding.currentPrice * getHoldingTotalQuantity(holding) * (holding.currentPriceExchangeRate || 1);
}

function formatGainWithPct(gain, base) {
  const pct = base > 0 ? (gain / base) * 100 : 0;
  const sign = gain >= 0 ? '+' : '';
  return `${formatCurrency(gain)} (${sign}${pct.toFixed(1).replace('.', ',')} %)`;
}

function renderDepotView() {
  let totalInvested = 0;
  let totalValue = 0;
  data.depots.forEach(depot => {
    depot.holdings.forEach(h => {
      totalInvested += getHoldingCostBasisCHF(h);
      totalValue += getHoldingCurrentValue(h);
    });
  });
  const totalGain = totalValue - totalInvested;
  const totalGainPct = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;

  document.getElementById('depot-invested-total').textContent = formatCurrency(totalInvested);
  document.getElementById('depot-value-total').textContent = formatCurrency(totalValue);
  const gainEl = document.getElementById('depot-gain-total');
  const sign = totalGain >= 0 ? '+' : '';
  gainEl.textContent = `${formatCurrency(totalGain)} (${sign}${totalGainPct.toFixed(1).replace('.', ',')} %)`;
  gainEl.className = `summary-value ${totalGain < 0 ? 'negative' : 'positive'}`;

  const container = document.getElementById('depots-list');
  if (data.depots.length === 0) {
    container.innerHTML = '<p class="empty-hint">Noch keine Depots angelegt.</p>';
  } else {
    container.innerHTML = data.depots.map(renderDepotHtml).join('');
  }

  container.querySelectorAll('[data-rename-depot]').forEach(el => {
    el.addEventListener('click', () => startInlineEdit(el, (newName) => renameDepot(el.dataset.renameDepot, newName)));
  });
  container.querySelectorAll('[data-delete-depot]').forEach(btn => {
    btn.addEventListener('click', () => deleteDepot(btn.dataset.deleteDepot));
  });
  container.querySelectorAll('[data-add-holding-to]').forEach(btn => {
    btn.addEventListener('click', () => {
      const depotId = btn.dataset.addHoldingTo;
      const nameInput = container.querySelector(`.new-holding-name[data-depot-id="${depotId}"]`);
      const typeSelect = container.querySelector(`.new-holding-type[data-depot-id="${depotId}"]`);
      addHoldingToDepot(depotId, nameInput.value, typeSelect.value);
      nameInput.value = '';
    });
  });
  container.querySelectorAll('.new-holding-name').forEach(input => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const depotId = input.dataset.depotId;
        const typeSelect = container.querySelector(`.new-holding-type[data-depot-id="${depotId}"]`);
        addHoldingToDepot(depotId, input.value, typeSelect.value);
        input.value = '';
      }
    });
  });
  container.querySelectorAll('[data-rename-holding]').forEach(el => {
    el.addEventListener('click', () => startInlineEdit(el, (newName) => renameHolding(el.dataset.renameHolding, newName)));
  });
  container.querySelectorAll('[data-delete-holding]').forEach(btn => {
    btn.addEventListener('click', () => deleteHolding(btn.dataset.deleteHolding));
  });
  container.querySelectorAll('[data-toggle-holding]').forEach(btn => {
    btn.addEventListener('click', () => toggleHoldingExpanded(btn.dataset.toggleHolding));
  });
  container.querySelectorAll('[data-edit-current-value]').forEach(el => {
    el.addEventListener('click', () => openCurrentValueModal(el.dataset.editCurrentValue));
  });
  container.querySelectorAll('[data-add-purchase]').forEach(btn => {
    btn.addEventListener('click', () => openPurchaseModal(btn.dataset.addPurchase, null));
  });
  container.querySelectorAll('[data-edit-purchase]').forEach(row => {
    row.addEventListener('click', () => openPurchaseModal(row.dataset.holdingId, row.dataset.editPurchase));
  });
  container.querySelectorAll('[data-add-sale]').forEach(btn => {
    btn.addEventListener('click', () => openSaleModal(btn.dataset.addSale, null));
  });
  container.querySelectorAll('[data-edit-sale]').forEach(row => {
    row.addEventListener('click', () => openSaleModal(row.dataset.holdingId, row.dataset.editSale));
  });
}

function renderDepotHtml(depot) {
  const holdingsHtml = depot.holdings.map(h => renderHoldingHtml(depot, h)).join('');
  return `
    <div class="depot-card" data-depot-id="${depot.id}">
      <div class="depot-header">
        <span class="depot-name" data-rename-depot="${depot.id}">${escapeHtml(depot.name)}</span>
        <button type="button" class="icon-btn small" data-delete-depot="${depot.id}" aria-label="Depot löschen">✕</button>
      </div>
      <div class="depot-holdings">
        ${holdingsHtml || '<p class="empty-hint">Keine Positionen in diesem Depot.</p>'}
      </div>
      <div class="depot-add-holding">
        <input type="text" class="new-holding-name" data-depot-id="${depot.id}" placeholder="Name (z. B. Apple, Bitcoin)">
        <select class="new-holding-type" data-depot-id="${depot.id}">
          <option value="Aktie">Aktie</option>
          <option value="Krypto">Krypto</option>
          <option value="Fonds">Fonds</option>
          <option value="Sonstiges">Sonstiges</option>
        </select>
        <button type="button" class="btn-secondary" data-add-holding-to="${depot.id}">+ Position</button>
      </div>
    </div>`;
}

function renderHoldingHtml(depot, holding) {
  const qty = getHoldingTotalQuantity(holding);
  const closed = isHoldingClosed(holding);
  const hasSales = getHoldingSales(holding).length > 0;
  const realized = getHoldingRealizedGainCHF(holding);
  const soldCostBase = getHoldingAvgCostPerUnitCHF(holding) * getHoldingSoldQuantity(holding);

  const realizedStat = hasSales ? `
        <div class="holding-stat">
          <span class="holding-stat-label">Realisiert</span>
          <span class="holding-stat-value ${realized < 0 ? 'negative' : 'positive'}">${formatGainWithPct(realized, soldCostBase)}</span>
        </div>` : '';

  let statsHtml;
  if (closed) {
    statsHtml = `
        <div class="holding-stat">
          <span class="holding-stat-label">Status</span>
          <span class="holding-stat-value">Verkauft</span>
        </div>${realizedStat}`;
  } else {
    const invested = getHoldingCostBasisCHF(holding);
    const value = getHoldingCurrentValue(holding);
    const gain = value - invested;
    // Kurs wurde in Fremdwährung erfasst -> als kleine Zusatzzeile zeigen,
    // damit der eingegebene Kurs nicht hinter der CHF-Umrechnung verschwindet.
    const nativeValueNote = (holding.currentValue != null && holding.currentPrice != null
      && holding.currentPriceCurrency && holding.currentPriceCurrency !== 'CHF')
      ? `<span class="tx-amount-chf">${formatAmountInCurrency(holding.currentPrice * qty, holding.currentPriceCurrency)}</span>`
      : '';
    statsHtml = `
        <div class="holding-stat">
          <span class="holding-stat-label">Anzahl</span>
          <span class="holding-stat-value">${formatQuantity(qty)}</span>
        </div>
        <div class="holding-stat">
          <span class="holding-stat-label">Investiert</span>
          <span class="holding-stat-value">${formatCurrency(invested)}</span>
        </div>
        <div class="holding-stat editable" data-edit-current-value="${holding.id}" title="Aktuellen Wert bearbeiten">
          <span class="holding-stat-label">Akt. Wert</span>
          <span class="holding-stat-value">${holding.currentValue != null ? formatCurrency(value) : 'setzen'}</span>
          ${nativeValueNote}
        </div>
        <div class="holding-stat">
          <span class="holding-stat-label">Gewinn/Verlust</span>
          <span class="holding-stat-value ${gain < 0 ? 'negative' : 'positive'}">${formatGainWithPct(gain, invested)}</span>
        </div>${realizedStat}`;
  }

  const sellBtn = qty > 1e-9
    ? `<button type="button" class="btn-secondary" data-add-sale="${holding.id}">− Verkauf</button>`
    : '';

  return `
    <div class="holding-card ${closed ? 'closed' : ''}" data-holding-id="${holding.id}">
      <div class="holding-top">
        <span class="holding-type-badge">${escapeHtml(holding.type)}</span>
        <span class="holding-name" data-rename-holding="${holding.id}">${escapeHtml(holding.name)}</span>
        <button type="button" class="icon-btn small" data-toggle-holding="${holding.id}" aria-label="Transaktionen anzeigen">${holding.expanded ? '⌄' : '›'}</button>
        <button type="button" class="icon-btn small" data-delete-holding="${holding.id}" aria-label="Position löschen">✕</button>
      </div>
      <div class="holding-stats">${statsHtml}
      </div>
      <div class="holding-purchases ${holding.expanded ? '' : 'hidden'}">
        ${renderHoldingTransactionsHtml(holding)}
        <div class="holding-tx-actions">
          <button type="button" class="btn-secondary" data-add-purchase="${holding.id}">+ Kauf</button>
          ${sellBtn}
        </div>
      </div>
    </div>`;
}

function renderHoldingTransactionsHtml(holding) {
  const rows = [
    ...holding.purchases.map(p => ({ date: p.date, html: renderPurchaseRowHtml(holding, p) })),
    ...getHoldingSales(holding).map(s => ({ date: s.date, html: renderSaleRowHtml(holding, s) }))
  ];
  if (rows.length === 0) return '<p class="empty-hint">Noch keine Transaktionen erfasst.</p>';
  return rows.sort((a, b) => b.date.localeCompare(a.date)).map(r => r.html).join('');
}

function buildTxMetaHtml(tx) {
  const dateStr = dateFmt.format(new Date(tx.date + 'T00:00:00'));
  const rate = tx.exchangeRate || 1;
  const currencyNote = tx.currency !== 'CHF' ? ` · ${escapeHtml(tx.currency)} @ ${rate}` : '';
  const feeNote = tx.fee ? ` · Courtage ${formatAmountInCurrency(tx.fee, tx.currency)}` : '';
  return `${dateStr} · ${formatQuantity(tx.quantity)} Stk.${currencyNote}${feeNote}`;
}

/* Bei Fremdwährungstransaktionen steht der tatsächlich eingegebene Betrag
   in seiner Originalwährung im Vordergrund, die CHF-Umrechnung nur als
   kleine Zusatzzeile - vorher wurde ausschliesslich CHF angezeigt. */
function renderPurchaseRowHtml(holding, purchase) {
  const chfAmount = getPurchaseCostCHF(purchase);
  const isForeign = purchase.currency && purchase.currency !== 'CHF';
  const primary = isForeign
    ? formatAmountInCurrency(purchase.amount + (purchase.fee || 0), purchase.currency)
    : formatCurrency(chfAmount);
  const secondary = isForeign ? `<span class="tx-amount-chf">≈ ${formatCurrency(chfAmount)}</span>` : '';
  return `
    <div class="purchase-row" data-holding-id="${holding.id}" data-edit-purchase="${purchase.id}">
      <span class="tx-badge buy">Kauf</span>
      <span class="purchase-row-main">${buildTxMetaHtml(purchase)}</span>
      <span class="purchase-row-amount">${primary}${secondary}</span>
    </div>`;
}

function renderSaleRowHtml(holding, sale) {
  const gain = getSaleGainCHF(holding, sale);
  const sign = gain >= 0 ? '+' : '';
  const proceedsChf = getSaleProceedsCHF(sale);
  const isForeign = sale.currency && sale.currency !== 'CHF';
  const primary = isForeign
    ? formatAmountInCurrency(sale.amount - (sale.fee || 0), sale.currency)
    : formatCurrency(proceedsChf);
  const secondary = isForeign ? `<span class="tx-amount-chf">≈ ${formatCurrency(proceedsChf)}</span>` : '';
  return `
    <div class="purchase-row" data-holding-id="${holding.id}" data-edit-sale="${sale.id}">
      <span class="tx-badge sell">Verkauf</span>
      <span class="purchase-row-main">${buildTxMetaHtml(sale)}</span>
      <span class="purchase-row-amount">
        ${primary}${secondary}
        <span class="tx-gain ${gain < 0 ? 'negative' : 'positive'}">${sign}${formatCurrency(gain)}</span>
      </span>
    </div>`;
}

function addNewDepot() {
  const input = document.getElementById('new-depot-name');
  const name = input.value.trim();
  if (!name) return;
  mutate(`Depot "${name}" hinzugefügt`, () => {
    data.depots.push({ id: uid(), name, holdings: [] });
  });
  input.value = '';
}

function renameDepot(depotId, newName) {
  const depot = findDepot(depotId);
  if (!depot) return;
  const oldName = depot.name;
  mutate(`Depot "${oldName}" umbenannt in "${newName}"`, () => {
    depot.name = newName;
  });
}

function deleteDepot(depotId) {
  const depot = findDepot(depotId);
  if (!depot) return;
  mutate(`Depot "${depot.name}" gelöscht`, () => {
    data.depots = data.depots.filter(d => d.id !== depotId);
  });
}

function addHoldingToDepot(depotId, name, type) {
  name = name.trim();
  if (!name) return;
  const depot = findDepot(depotId);
  if (!depot) return;
  mutate(`Position "${name}" zu Depot "${depot.name}" hinzugefügt`, () => {
    depot.holdings.push({ id: uid(), name, type: type || 'Sonstiges', currentValue: null, expanded: true, purchases: [], sales: [] });
  });
}

function renameHolding(holdingId, newName) {
  const found = findHolding(holdingId);
  if (!found) return;
  const oldName = found.holding.name;
  mutate(`Position "${oldName}" umbenannt in "${newName}"`, () => {
    found.holding.name = newName;
  });
}

function deleteHolding(holdingId) {
  const found = findHolding(holdingId);
  if (!found) return;
  mutate(`Position "${found.holding.name}" gelöscht`, () => {
    found.depot.holdings = found.depot.holdings.filter(h => h.id !== holdingId);
  });
}

function toggleHoldingExpanded(holdingId) {
  const found = findHolding(holdingId);
  if (!found) return;
  found.holding.expanded = !found.holding.expanded;
  saveData();
  renderDepotView();
}

function openPurchaseModal(holdingId, purchaseId) {
  const found = findHolding(holdingId);
  if (!found) return;
  const form = document.getElementById('purchase-form');
  form.dataset.holdingId = holdingId;
  form.dataset.purchaseId = purchaseId || '';
  const deleteBtn = document.getElementById('btn-delete-purchase');

  if (purchaseId) {
    const purchase = found.holding.purchases.find(p => p.id === purchaseId);
    if (!purchase) return;
    document.getElementById('purchase-modal-title').textContent = 'Kauf bearbeiten';
    document.getElementById('purchase-date').value = purchase.date;
    document.getElementById('purchase-quantity').value = purchase.quantity;
    document.getElementById('purchase-amount').value = purchase.amount;
    document.getElementById('purchase-fee').value = purchase.fee || 0;
    document.getElementById('purchase-currency').value = purchase.currency;
    document.getElementById('purchase-exchange-rate').value = purchase.exchangeRate;
    // Nur zur Anzeige errechnet, nicht gespeichert - Betrag/Anzahl bleiben
    // die eigentlichen Datenfelder.
    document.getElementById('purchase-price').value = purchase.quantity > 0
      ? +(purchase.amount / purchase.quantity).toFixed(6)
      : '';
    deleteBtn.classList.remove('hidden');
  } else {
    document.getElementById('purchase-modal-title').textContent = 'Kauf hinzufügen';
    document.getElementById('purchase-date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('purchase-quantity').value = '';
    document.getElementById('purchase-price').value = '';
    document.getElementById('purchase-amount').value = '';
    document.getElementById('purchase-fee').value = 0;
    document.getElementById('purchase-currency').value = 'CHF';
    document.getElementById('purchase-exchange-rate').value = 1;
    deleteBtn.classList.add('hidden');
  }

  openModal('purchase-modal');
}

/* Einstandskurs ist reine Eingabehilfe: sobald Anzahl und Kurs pro Stück
   vorliegen, wird der Betrag daraus berechnet und überschrieben. Wer
   stattdessen direkt den Gesamtbetrag kennt, lässt den Kurs einfach leer. */
function updatePurchaseAmountFromPrice() {
  const quantity = parseFloat(document.getElementById('purchase-quantity').value);
  const price = parseFloat(document.getElementById('purchase-price').value);
  if (!quantity || quantity <= 0 || !price || price <= 0) return;
  document.getElementById('purchase-amount').value = (quantity * price).toFixed(2);
}

function handlePurchaseSubmit(e) {
  e.preventDefault();
  const form = document.getElementById('purchase-form');
  const holdingId = form.dataset.holdingId;
  const purchaseId = form.dataset.purchaseId;
  const found = findHolding(holdingId);
  if (!found) return;

  const date = document.getElementById('purchase-date').value;
  const quantity = parseFloat(document.getElementById('purchase-quantity').value);
  const amount = parseFloat(document.getElementById('purchase-amount').value);
  const fee = parseFloat(document.getElementById('purchase-fee').value) || 0;
  const currency = document.getElementById('purchase-currency').value.trim().toUpperCase() || 'CHF';
  const exchangeRate = parseFloat(document.getElementById('purchase-exchange-rate').value) || 1;
  const hint = document.getElementById('purchase-quantity-hint');
  hint.classList.add('hidden');

  if (!date || !quantity || quantity <= 0 || !amount || amount <= 0) return;

  const holdingName = found.holding.name;

  if (purchaseId) {
    // Beim Verkleinern eines Kaufs darf der Bestand nicht unter die bereits
    // verkaufte Menge fallen.
    const existing = found.holding.purchases.find(p => p.id === purchaseId);
    const minQty = getHoldingSoldQuantity(found.holding) - (getHoldingBoughtQuantity(found.holding) - existing.quantity);
    if (quantity < minQty - 1e-9) {
      hint.textContent = `Mindestens ${formatQuantity(minQty)} Stk., da bereits ${formatQuantity(getHoldingSoldQuantity(found.holding))} Stk. verkauft sind.`;
      hint.classList.remove('hidden');
      return;
    }
    mutate(`Kauf bei "${holdingName}" bearbeitet`, () => {
      Object.assign(existing, { date, quantity, amount, fee, currency, exchangeRate });
    });
  } else {
    mutate(`Kauf bei "${holdingName}" hinzugefügt (${formatQuantity(quantity)} Stk.)`, () => {
      found.holding.purchases.push({ id: uid(), date, quantity, amount, fee, currency, exchangeRate });
    });
  }

  closeModal('purchase-modal');
}

function deleteCurrentPurchase() {
  const form = document.getElementById('purchase-form');
  const holdingId = form.dataset.holdingId;
  const purchaseId = form.dataset.purchaseId;
  if (!purchaseId) return;
  const found = findHolding(holdingId);
  if (!found) return;

  const purchase = found.holding.purchases.find(p => p.id === purchaseId);
  const remainingAfter = getHoldingBoughtQuantity(found.holding) - purchase.quantity - getHoldingSoldQuantity(found.holding);
  if (remainingAfter < -1e-9) {
    const hint = document.getElementById('purchase-quantity-hint');
    hint.textContent = 'Dieser Kauf kann nicht gelöscht werden, weil davon bereits Stück verkauft wurden.';
    hint.classList.remove('hidden');
    return;
  }

  mutate(`Kauf bei "${found.holding.name}" gelöscht`, () => {
    found.holding.purchases = found.holding.purchases.filter(p => p.id !== purchaseId);
  });
  closeModal('purchase-modal');
}

function openSaleModal(holdingId, saleId) {
  const found = findHolding(holdingId);
  if (!found) return;
  const form = document.getElementById('sale-form');
  form.dataset.holdingId = holdingId;
  form.dataset.saleId = saleId || '';
  const deleteBtn = document.getElementById('btn-delete-sale');
  const existing = saleId ? getHoldingSales(found.holding).find(s => s.id === saleId) : null;

  if (saleId && !existing) return;

  if (existing) {
    document.getElementById('sale-modal-title').textContent = 'Verkauf bearbeiten';
    document.getElementById('sale-date').value = existing.date;
    document.getElementById('sale-quantity').value = existing.quantity;
    document.getElementById('sale-amount').value = existing.amount;
    document.getElementById('sale-fee').value = existing.fee || 0;
    document.getElementById('sale-currency').value = existing.currency;
    document.getElementById('sale-exchange-rate').value = existing.exchangeRate;
    deleteBtn.classList.remove('hidden');
  } else {
    document.getElementById('sale-modal-title').textContent = 'Verkauf erfassen';
    document.getElementById('sale-date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('sale-quantity').value = '';
    document.getElementById('sale-amount').value = '';
    document.getElementById('sale-fee').value = 0;
    document.getElementById('sale-currency').value = 'CHF';
    document.getElementById('sale-exchange-rate').value = 1;
    deleteBtn.classList.add('hidden');
  }

  const hint = document.getElementById('sale-quantity-hint');
  hint.classList.remove('error');
  hint.textContent = `Verfügbar: ${formatQuantity(getSellableQuantity(found.holding, existing))} Stk.`;
  updateSalePreview();
  openModal('sale-modal');
}

/* Beim Bearbeiten zählt die eigene Menge wieder zum verfügbaren Bestand. */
function getSellableQuantity(holding, existingSale) {
  return getHoldingTotalQuantity(holding) + (existingSale ? existingSale.quantity : 0);
}

function updateSalePreview() {
  const form = document.getElementById('sale-form');
  const el = document.getElementById('sale-preview');
  const found = findHolding(form.dataset.holdingId);
  if (!found) { el.textContent = ''; return; }

  const quantity = parseFloat(document.getElementById('sale-quantity').value);
  const amount = parseFloat(document.getElementById('sale-amount').value);
  const fee = parseFloat(document.getElementById('sale-fee').value) || 0;
  const exchangeRate = parseFloat(document.getElementById('sale-exchange-rate').value) || 1;

  if (!quantity || quantity <= 0 || isNaN(amount)) {
    el.textContent = '';
    el.className = 'sale-preview';
    return;
  }

  const proceeds = (amount - fee) * exchangeRate;
  const cost = getHoldingAvgCostPerUnitCHF(found.holding) * quantity;
  const gain = proceeds - cost;
  const sign = gain >= 0 ? '+' : '';
  el.innerHTML = `Erlös netto ${formatCurrency(proceeds)} − Einstand ${formatCurrency(cost)} =
    <strong>${sign}${formatCurrency(gain)}</strong>`;
  el.className = `sale-preview ${gain < 0 ? 'negative' : 'positive'}`;
}

function handleSaleSubmit(e) {
  e.preventDefault();
  const form = document.getElementById('sale-form');
  const holdingId = form.dataset.holdingId;
  const saleId = form.dataset.saleId;
  const found = findHolding(holdingId);
  if (!found) return;

  const date = document.getElementById('sale-date').value;
  const quantity = parseFloat(document.getElementById('sale-quantity').value);
  const amount = parseFloat(document.getElementById('sale-amount').value);
  const fee = parseFloat(document.getElementById('sale-fee').value) || 0;
  const currency = document.getElementById('sale-currency').value.trim().toUpperCase() || 'CHF';
  const exchangeRate = parseFloat(document.getElementById('sale-exchange-rate').value) || 1;

  if (!date || !quantity || quantity <= 0 || isNaN(amount) || amount < 0) return;

  const existing = saleId ? getHoldingSales(found.holding).find(s => s.id === saleId) : null;
  const available = getSellableQuantity(found.holding, existing);
  const hint = document.getElementById('sale-quantity-hint');

  if (quantity > available + 1e-9) {
    hint.textContent = `Es sind nur ${formatQuantity(available)} Stk. verfügbar.`;
    hint.classList.add('error');
    return;
  }

  const holdingName = found.holding.name;

  if (existing) {
    mutate(`Verkauf bei "${holdingName}" bearbeitet`, () => {
      Object.assign(existing, { date, quantity, amount, fee, currency, exchangeRate });
    });
  } else {
    const gain = (amount - fee) * exchangeRate - getHoldingAvgCostPerUnitCHF(found.holding) * quantity;
    mutate(`Verkauf bei "${holdingName}" (${formatQuantity(quantity)} Stk., ${gain >= 0 ? '+' : ''}${formatCurrency(gain)})`, () => {
      found.holding.sales = found.holding.sales || [];
      found.holding.sales.push({ id: uid(), date, quantity, amount, fee, currency, exchangeRate });
    });
  }

  closeModal('sale-modal');
}

function deleteCurrentSale() {
  const form = document.getElementById('sale-form');
  const holdingId = form.dataset.holdingId;
  const saleId = form.dataset.saleId;
  if (!saleId) return;
  const found = findHolding(holdingId);
  if (!found) return;

  mutate(`Verkauf bei "${found.holding.name}" gelöscht`, () => {
    found.holding.sales = getHoldingSales(found.holding).filter(s => s.id !== saleId);
  });
  closeModal('sale-modal');
}

/* Währung/Kurs des jüngsten Kaufs als Vorschlag, falls noch nie ein
   Kurs für den aktuellen Wert gesetzt wurde. */
function getHoldingDefaultCurrency(holding) {
  if (holding.purchases.length === 0) return { currency: 'CHF', exchangeRate: 1 };
  const latest = holding.purchases.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  return { currency: latest.currency, exchangeRate: latest.exchangeRate || 1 };
}

function openCurrentValueModal(holdingId) {
  const found = findHolding(holdingId);
  if (!found) return;
  const holding = found.holding;
  const qty = getHoldingTotalQuantity(holding);
  const valueForm = document.getElementById('current-value-form');
  valueForm.dataset.holdingId = holdingId;
  delete valueForm.dataset.ticker;
  delete valueForm.dataset.coinId;

  let currency, rate, price;
  if (holding.currentPrice != null) {
    currency = holding.currentPriceCurrency || 'CHF';
    rate = holding.currentPriceExchangeRate || 1;
    price = holding.currentPrice;
  } else {
    const def = getHoldingDefaultCurrency(holding);
    currency = def.currency;
    rate = def.exchangeRate;
    // Altdaten, die nur einen CHF-Totalwert kennen: Kurs daraus zurückrechnen,
    // statt den Wert leer/verloren wirken zu lassen.
    price = (holding.currentValue != null && qty > 0) ? (holding.currentValue / rate) / qty : null;
  }

  document.getElementById('current-value-price').value = price != null ? +price.toFixed(6) : '';
  document.getElementById('current-value-currency').value = currency;
  document.getElementById('current-value-exchange-rate').value = rate;
  const isCrypto = holding.type === 'Krypto';
  document.getElementById('price-lookup').classList.toggle('hidden', !isCrypto);
  document.getElementById('price-lookup-symbol').value = holding.ticker || '';
  setPriceLookupStatus('', '');
  updateCurrentValuePreview();
  openModal('current-value-modal');
}

function setPriceLookupStatus(text, level) {
  const el = document.getElementById('price-lookup-status');
  el.textContent = text;
  el.className = `price-lookup-status ${level}`;
}

/* Kryptokurs in CHF über die öffentliche CoinGecko-API (ohne Schlüssel,
   aus dem Browser erlaubt). Für Aktien gibt es keine solche Quelle ohne
   eigenen Server, dort bleibt die manuelle Eingabe. */
async function lookupCryptoPrice() {
  const holdingId = document.getElementById('current-value-form').dataset.holdingId;
  const found = findHolding(holdingId);
  const symbol = document.getElementById('price-lookup-symbol').value.trim().toUpperCase();
  if (!found || !symbol) {
    setPriceLookupStatus('Bitte ein Symbol eingeben, z. B. BTC.', 'error');
    return;
  }
  const button = document.getElementById('btn-price-lookup');
  button.disabled = true;
  setPriceLookupStatus('Kurs wird abgerufen …', '');
  try {
    let coinId = found.holding.ticker === symbol ? found.holding.coinId : null;
    let coinName = '';
    if (!coinId) {
      const res = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(symbol)}`);
      if (!res.ok) throw new Error(`Suche fehlgeschlagen (${res.status})`);
      const matches = (await res.json()).coins.filter(c => c.symbol.toUpperCase() === symbol);
      if (matches.length === 0) throw new Error(`Kein Coin mit dem Symbol ${symbol} gefunden.`);
      // Bei gleichen Symbolen den Coin mit der höchsten Marktkapitalisierung nehmen.
      matches.sort((a, b) => (a.market_cap_rank || 1e9) - (b.market_cap_rank || 1e9));
      coinId = matches[0].id;
      coinName = matches[0].name;
    }
    const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coinId)}&vs_currencies=chf`);
    if (!res.ok) throw new Error(res.status === 429 ? 'Zu viele Abfragen – bitte in einer Minute erneut versuchen.' : `Abfrage fehlgeschlagen (${res.status})`);
    const price = (await res.json())[coinId]?.chf;
    if (price == null) throw new Error('Für diesen Coin gibt es keinen CHF-Kurs.');

    document.getElementById('current-value-price').value = price;
    document.getElementById('current-value-currency').value = 'CHF';
    document.getElementById('current-value-exchange-rate').value = 1;
    updateCurrentValuePreview();
    const form = document.getElementById('current-value-form');
    form.dataset.ticker = symbol;
    form.dataset.coinId = coinId;
    const time = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
    setPriceLookupStatus(`${coinName || symbol}: ${formatCurrency(price)} (CoinGecko, ${time}). Mit „Speichern" übernehmen.`, 'ok');
  } catch (err) {
    setPriceLookupStatus(err instanceof TypeError ? 'Keine Verbindung zu CoinGecko.' : err.message, 'error');
  } finally {
    button.disabled = false;
  }
}

function updateCurrentValuePreview() {
  const form = document.getElementById('current-value-form');
  const el = document.getElementById('current-value-preview');
  const found = findHolding(form.dataset.holdingId);
  if (!found) { el.textContent = ''; return; }

  const price = parseFloat(document.getElementById('current-value-price').value);
  const rate = parseFloat(document.getElementById('current-value-exchange-rate').value) || 1;
  const currency = document.getElementById('current-value-currency').value.trim() || 'CHF';
  const qty = getHoldingTotalQuantity(found.holding);

  if (!price || price <= 0 || qty <= 0) {
    el.textContent = '';
    return;
  }

  el.innerHTML = `${formatQuantity(qty)} Stk. × ${formatAmountInCurrency(price, currency)} =
    <strong>${formatCurrency(price * qty * rate)}</strong>`;
}

function handleCurrentValueSubmit(e) {
  e.preventDefault();
  const holdingId = document.getElementById('current-value-form').dataset.holdingId;
  const found = findHolding(holdingId);
  if (!found) return;

  const price = parseFloat(document.getElementById('current-value-price').value);
  const currency = document.getElementById('current-value-currency').value.trim().toUpperCase() || 'CHF';
  const exchangeRate = parseFloat(document.getElementById('current-value-exchange-rate').value) || 1;
  if (isNaN(price) || price < 0) return;

  const qty = getHoldingTotalQuantity(found.holding);
  const totalChf = price * qty * exchangeRate;

  mutate(`Aktueller Kurs von "${found.holding.name}" auf ${formatAmountInCurrency(price, currency)} gesetzt (${formatCurrency(totalChf)})`, () => {
    found.holding.currentValue = totalChf;
    found.holding.currentPrice = price;
    found.holding.currentPriceCurrency = currency;
    found.holding.currentPriceExchangeRate = exchangeRate;
    const form = document.getElementById('current-value-form');
    if (form.dataset.ticker) {
      found.holding.ticker = form.dataset.ticker;
      found.holding.coinId = form.dataset.coinId;
    }
  });
  closeModal('current-value-modal');
}

/* ---------- Forecast (Jahresplanung) ---------- */

const MONTH_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const FORECAST_PRESETS = {
  all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  quarter: [2, 5, 8, 11],
  half: [5, 11],
  none: []
};

function ensureForecast() {
  if (!data.forecast) data.forecast = { positions: [] };
  if (!data.forecast.positions) data.forecast.positions = [];
  return data.forecast;
}

function getForecastMonthlyTotals() {
  const income = new Array(12).fill(0);
  const expense = new Array(12).fill(0);
  ensureForecast().positions.forEach(p => {
    const target = p.type === 'income' ? income : expense;
    (p.months || []).forEach(m => {
      if (m >= 0 && m < 12) target[m] += p.amount;
    });
  });
  return { income, expense };
}

function getForecastPositionYearTotal(p) {
  return p.amount * (p.months ? p.months.length : 0);
}

function getForecastCategoryLabel(type, categoryValue) {
  return type === 'expense' ? getCategoryDisplayName(categoryValue) : categoryValue;
}

/* Positionen aus der Zeit vor der Kategorie-Auswahl haben noch eine freie
   "name"-Bezeichnung statt einer echten Kategorie-Referenz. */
function getForecastPositionLabel(p) {
  if (p.category) return getForecastCategoryLabel(p.type, p.category);
  return p.name || '';
}

function populateForecastCategorySelect(type, legacyLabel) {
  populateCategorySelect(type, 'forecast-category');
  if (legacyLabel) {
    const select = document.getElementById('forecast-category');
    const opt = document.createElement('option');
    opt.value = '__legacy__';
    opt.textContent = `${legacyLabel} (bisher, bitte Kategorie wählen)`;
    select.insertBefore(opt, select.firstChild);
    select.value = '__legacy__';
  }
}

function formatMonthsList(months) {
  if (!months || months.length === 0) return '—';
  const sorted = months.slice().sort((a, b) => a - b);
  if (sorted.length === 12) return 'Jeden Monat';
  return sorted.map(m => MONTH_SHORT[m]).join(', ');
}

function renderForecastView() {
  ensureForecast();
  const { income, expense } = getForecastMonthlyTotals();
  const yearIncome = income.reduce((a, b) => a + b, 0);
  const yearExpense = expense.reduce((a, b) => a + b, 0);
  const yearSaldo = yearIncome - yearExpense;

  document.getElementById('forecast-income-total').textContent = formatCurrency(yearIncome);
  document.getElementById('forecast-expense-total').textContent = formatCurrency(yearExpense);
  const saldoEl = document.getElementById('forecast-saldo-total');
  saldoEl.textContent = formatCurrency(yearSaldo);
  saldoEl.className = `summary-value ${yearSaldo < 0 ? 'negative' : 'positive'}`;

  let cumulative = 0;
  const rows = [];
  for (let m = 0; m < 12; m++) {
    const saldo = income[m] - expense[m];
    cumulative += saldo;
    rows.push(`<tr>
      <td>${MONTH_SHORT[m]}</td>
      <td class="col-income">${income[m] ? formatAmountCompact(income[m]) : '–'}</td>
      <td class="col-expense">${expense[m] ? formatAmountCompact(expense[m]) : '–'}</td>
      <td class="${saldo < 0 ? 'col-negative' : ''}">${formatAmountCompact(saldo)}</td>
      <td class="${cumulative < 0 ? 'col-negative' : ''}">${formatAmountCompact(cumulative)}</td>
    </tr>`);
  }
  document.getElementById('forecast-table-body').innerHTML = rows.join('');
  document.getElementById('forecast-table-foot').innerHTML = `<tr>
    <td>Jahr</td>
    <td class="col-income">${formatAmountCompact(yearIncome)}</td>
    <td class="col-expense">${formatAmountCompact(yearExpense)}</td>
    <td class="${yearSaldo < 0 ? 'col-negative' : ''}">${formatAmountCompact(yearSaldo)}</td>
    <td></td>
  </tr>`;

  renderForecastPositionList('expense');
  renderForecastPositionList('income');
}

function renderForecastPositionList(type) {
  const container = document.getElementById(type === 'income' ? 'forecast-income-list' : 'forecast-expense-list');
  const positions = ensureForecast().positions
    .filter(p => p.type === type)
    .sort((a, b) => getForecastPositionYearTotal(b) - getForecastPositionYearTotal(a));

  if (positions.length === 0) {
    container.innerHTML = `<p class="empty-hint">Noch keine ${type === 'income' ? 'Einnahmen' : 'Ausgaben'}-Positionen erfasst.</p>`;
    return;
  }

  const typeTotal = positions.reduce((s, p) => s + getForecastPositionYearTotal(p), 0);
  container.innerHTML = positions.map(p => renderForecastPositionRow(p, type === 'expense' ? typeTotal : null)).join('');
  container.querySelectorAll('[data-edit-forecast]').forEach(el => {
    el.addEventListener('click', () => openForecastPositionModal(null, el.dataset.editForecast));
  });
  container.querySelectorAll('[data-delete-forecast]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteForecastPosition(btn.dataset.deleteForecast);
    });
  });
}

function renderForecastPositionRow(p, typeTotal) {
  const yearTotal = getForecastPositionYearTotal(p);
  const perMonth = p.months && p.months.length > 1 ? `je ${formatCurrency(p.amount)}` : formatCurrency(p.amount);
  const pctTag = (typeTotal > 0)
    ? `<span class="forecast-item-pct">${((yearTotal / typeTotal) * 100).toFixed(1).replace('.', ',')} %</span>`
    : '';
  return `
    <div class="forecast-item" data-edit-forecast="${p.id}">
      <div class="forecast-item-info">
        <span class="forecast-item-name">${escapeHtml(getForecastPositionLabel(p))}</span>
        <span class="forecast-item-meta">${escapeHtml(formatMonthsList(p.months))} · ${perMonth}</span>
      </div>
      <div class="forecast-item-amounts">
        <span class="forecast-item-total ${p.type}">${formatCurrency(yearTotal)}</span>
        ${pctTag}
      </div>
      <button type="button" class="icon-btn small" data-delete-forecast="${p.id}" aria-label="Position löschen">✕</button>
    </div>`;
}

function setForecastType(type) {
  document.querySelectorAll('.forecast-type-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.forecastType === type);
  });
}

/* Beim manuellen Umschalten im Dialog (nicht beim ersten Öffnen) passt sich
   die Kategorieliste dem neuen Typ an - eine evtl. gezeigte Alt-Bezeichnung
   verliert dabei ihre Gültigkeit. */
function switchForecastType(type) {
  setForecastType(type);
  populateForecastCategorySelect(type);
}

function renderForecastMonthGrid(selected) {
  const grid = document.getElementById('forecast-month-grid');
  grid.innerHTML = MONTH_SHORT.map((name, i) =>
    `<button type="button" class="forecast-month-btn ${selected.includes(i) ? 'active' : ''}" data-month="${i}">${name}</button>`
  ).join('');
  grid.querySelectorAll('.forecast-month-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      document.getElementById('forecast-month-hint').classList.add('hidden');
    });
  });
}

function applyForecastPreset(preset) {
  const months = FORECAST_PRESETS[preset] || [];
  document.querySelectorAll('#forecast-month-grid .forecast-month-btn').forEach(btn => {
    btn.classList.toggle('active', months.includes(parseInt(btn.dataset.month, 10)));
  });
  document.getElementById('forecast-month-hint').classList.add('hidden');
}

function openForecastPositionModal(type, positionId) {
  const form = document.getElementById('forecast-form');
  form.reset();
  document.getElementById('forecast-month-hint').classList.add('hidden');
  const deleteBtn = document.getElementById('btn-delete-forecast');
  let selectedMonths = [];
  let posType = type || 'expense';
  let pos = null;

  if (positionId) {
    pos = ensureForecast().positions.find(p => p.id === positionId);
    if (!pos) return;
    posType = pos.type;
    selectedMonths = (pos.months || []).slice();
    document.getElementById('forecast-modal-title').textContent = 'Position bearbeiten';
    document.getElementById('forecast-id').value = pos.id;
    document.getElementById('forecast-amount').value = pos.amount;
    deleteBtn.classList.remove('hidden');
  } else {
    document.getElementById('forecast-modal-title').textContent = 'Position hinzufügen';
    document.getElementById('forecast-id').value = '';
    deleteBtn.classList.add('hidden');
  }

  setForecastType(posType);
  populateForecastCategorySelect(posType, pos && !pos.category ? pos.name : null);
  if (pos && pos.category) document.getElementById('forecast-category').value = pos.category;
  renderForecastMonthGrid(selectedMonths);
  openModal('forecast-modal');
}

function handleForecastFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('forecast-id').value;
  const categoryValue = document.getElementById('forecast-category').value;
  const amount = parseFloat(document.getElementById('forecast-amount').value);
  const type = document.querySelector('.forecast-type-btn.active').dataset.forecastType;
  const months = Array.from(document.querySelectorAll('#forecast-month-grid .forecast-month-btn.active'))
    .map(btn => parseInt(btn.dataset.month, 10))
    .sort((a, b) => a - b);

  if (!categoryValue || isNaN(amount) || amount <= 0) return;
  if (months.length === 0) {
    document.getElementById('forecast-month-hint').classList.remove('hidden');
    return;
  }

  // "__legacy__" heisst: die alte Bezeichnung wurde unverändert übernommen,
  // ohne dass eine echte Kategorie zugewiesen wurde.
  const keepLegacy = categoryValue === '__legacy__';
  ensureForecast();

  if (id) {
    const pos = data.forecast.positions.find(p => p.id === id);
    if (!pos) return;
    const label = keepLegacy ? getForecastPositionLabel(pos) : getForecastCategoryLabel(type, categoryValue);
    mutate(`Forecast-Position "${label}" bearbeitet`, () => {
      pos.type = type;
      pos.amount = amount;
      pos.months = months;
      if (!keepLegacy) {
        pos.category = categoryValue;
        delete pos.name;
      }
    });
  } else {
    const label = getForecastCategoryLabel(type, categoryValue);
    mutate(`Forecast-Position "${label}" hinzugefügt`, () => {
      data.forecast.positions.push({ id: uid(), type, category: categoryValue, amount, months });
    });
  }
  closeModal('forecast-modal');
}

function deleteForecastPosition(id) {
  const pos = ensureForecast().positions.find(p => p.id === id);
  if (!pos) return;
  const label = getForecastPositionLabel(pos);
  mutate(`Forecast-Position "${label}" gelöscht`, () => {
    data.forecast.positions = data.forecast.positions.filter(p => p.id !== id);
  });
}

function deleteCurrentForecastPosition() {
  const id = document.getElementById('forecast-id').value;
  if (!id) return;
  deleteForecastPosition(id);
  closeModal('forecast-modal');
}

function renderReportView() {
  document.getElementById('current-year').textContent = String(state.reportYear);

  const monthly = Array.from({ length: 12 }, (_, month) => {
    const entries = data.entries.filter(e => {
      const d = new Date(e.date + 'T00:00:00');
      return d.getFullYear() === state.reportYear && d.getMonth() === month;
    });
    const income = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const expense = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    return { month, income, expense, balance: income - expense };
  });

  const body = document.getElementById('report-table-body');
  body.innerHTML = monthly.map(m => {
    const label = monthOnlyFmt.format(new Date(state.reportYear, m.month, 1));
    const isEmpty = m.income === 0 && m.expense === 0;
    return `
      <tr${isEmpty ? ' class="report-empty-month"' : ''}>
        <td>${label.charAt(0).toUpperCase() + label.slice(1)}</td>
        <td class="col-income">${formatCurrency(m.income)}</td>
        <td class="col-expense">${formatCurrency(m.expense)}</td>
        <td style="color:${m.balance < 0 ? 'var(--expense)' : 'var(--income)'}">${formatCurrency(m.balance)}</td>
      </tr>`;
  }).join('');

  const totalIncome = monthly.reduce((s, m) => s + m.income, 0);
  const totalExpense = monthly.reduce((s, m) => s + m.expense, 0);
  const totalBalance = totalIncome - totalExpense;

  const foot = document.getElementById('report-table-foot');
  foot.innerHTML = `
    <tr>
      <td>Total ${state.reportYear}</td>
      <td class="col-income">${formatCurrency(totalIncome)}</td>
      <td class="col-expense">${formatCurrency(totalExpense)}</td>
      <td style="color:${totalBalance < 0 ? 'var(--expense)' : 'var(--income)'}">${formatCurrency(totalBalance)}</td>
    </tr>`;

  renderReportKpis(monthly);
  renderNetWorthTrendChart();
  renderExpenseTrendChart(monthly);
  renderReportCategoryTable();
  renderCategoryMonthMatrix();
}

/* Summe aller Kontostände unter Berücksichtigung nur der Buchungen bis
   und mit dem Stichtag (auch in der Zukunft). */
function getTotalNetWorthUpTo(cutoffDate) {
  return data.accounts.reduce((total, account) => total + getAccountBalanceUpTo(account, cutoffDate), 0);
}

function getNetWorthTrendForYear(year) {
  return Array.from({ length: 12 }, (_, m) => {
    const cutoff = `${year}-${String(m + 1).padStart(2, '0')}-${String(daysInMonth(year, m)).padStart(2, '0')}`;
    return getTotalNetWorthUpTo(cutoff);
  });
}

/* Kompakte, gerundete Achsenbeschriftung ohne CHF-Präfix und Rappen -
   für eine grobe Werteskala reicht das, exakte Beträge stehen ohnehin
   in der Bildunterschrift und der Monatstabelle darüber. */
function formatAxisValue(amount) {
  return Math.round(amount).toLocaleString('de-CH');
}

/* Horizontale Referenzlinien mit Wertbeschriftung für die Trend-Charts.
   Die Linien liegen im SVG (reine Striche verzerren nicht), die Zahlen
   dagegen als HTML-Overlay darüber - Text im gestreckten SVG
   (preserveAspectRatio="none") würde sonst seitenverzerrt gezeichnet. */
function buildTrendGrid(scaleMin, scaleMax, W, H, padL, padR, yFor, steps) {
  steps = steps || 3;
  let gridLines = '';
  let gridLabels = '';
  for (let i = 0; i <= steps; i++) {
    const v = scaleMin + (scaleMax - scaleMin) * (i / steps);
    const y = yFor(v);
    gridLines += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border)" stroke-width="1" vector-effect="non-scaling-stroke"></line>`;
    gridLabels += `<span class="trend-grid-label" style="top:${(y / H * 100).toFixed(2)}%">${formatAxisValue(v)}</span>`;
  }
  return { gridLines, gridLabels };
}

/* Weiche Kurve durch alle Punkte (Catmull-Rom in kubische Bézier
   umgerechnet) statt scharfer Liniensegmente - der Standard-"Look" bei
   modernen Finanz-Charts. */
function buildSmoothPath(points) {
  if (points.length < 2) return '';
  if (points.length === 2) {
    return `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)},${points[1].y.toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} `;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? 0 : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += `C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} `;
  }
  return d.trim();
}

function renderNetWorthTrendChart() {
  const container = document.getElementById('report-networth-chart');

  if (data.accounts.length === 0) {
    container.innerHTML = '<p class="empty-hint">Keine Konten angelegt.</p>';
    return;
  }

  const values = getNetWorthTrendForYear(state.reportYear);

  const W = 360, H = 176;
  const padL = 8, padR = 8, padT = 14, padB = 6;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slot = plotW / 12;
  const xCenter = i => padL + slot * (i + 0.5);
  const baseY = padT + plotH;

  // Bewusst NICHT auf 0 erweitert: das würde bei durchgehend positivem
  // Vermögen einen grossen leeren Bereich erzwingen und den eigentlichen
  // Verlauf stauchen. Ist das Vermögen wirklich mal negativ, zeigt sich
  // das an den Achsenwerten selbst.
  const minV = Math.min(...values);
  const maxV = Math.max(...values);
  const range = (maxV - minV) || Math.max(Math.abs(maxV), 1);
  const pad = range * 0.12;
  const scaleMin = minV - pad;
  const scaleMax = maxV + pad;
  const yFor = v => baseY - ((v - scaleMin) / (scaleMax - scaleMin)) * plotH;

  const pts = values.map((v, i) => ({ x: xCenter(i), y: yFor(v) }));
  const linePath = buildSmoothPath(pts);
  const areaPath = `${linePath} L ${pts[11].x.toFixed(1)},${baseY.toFixed(1)} L ${pts[0].x.toFixed(1)},${baseY.toFixed(1)} Z`;
  // Als HTML statt <circle>: preserveAspectRatio="none" skaliert X und Y
  // unterschiedlich stark, ein im SVG gezeichneter Kreis würde dadurch
  // oval statt rund erscheinen.
  const dots = pts.map(p =>
    `<span class="trend-dot" style="left:${(p.x / W * 100).toFixed(2)}%;top:${(p.y / H * 100).toFixed(2)}%"></span>`
  ).join('');

  const { gridLines, gridLabels } = buildTrendGrid(scaleMin, scaleMax, W, H, padL, padR, yFor);

  const first = values[0];
  const last = values[11];
  const change = last - first;
  const changePct = first !== 0 ? (change / Math.abs(first)) * 100 : 0;
  const sign = change >= 0 ? '+' : '';
  const captionClass = Math.abs(change) < 0.005 ? 'neutral' : change > 0 ? 'positive' : 'negative';
  const caption = Math.abs(change) < 0.005
    ? 'Das Vermögen ist über das Jahr etwa gleich geblieben.'
    : `${change > 0 ? 'Zuwachs' : 'Rückgang'}: ${sign}${formatCurrency(change)} (${sign}${changePct.toFixed(1).replace('.', ',')} %) seit Januar.`;

  const labels = MONTH_SHORT.map(name => `<span>${name}</span>`).join('');

  container.innerHTML = `
    <div class="trend-plot">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Vermögensentwicklung über das Jahr">
        <defs>
          <linearGradient id="networth-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.25"></stop>
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0"></stop>
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${areaPath}" fill="url(#networth-fill)"></path>
        <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"></path>
      </svg>
      <div class="trend-grid-labels">${gridLabels}</div>
      <div class="trend-dots">${dots}</div>
    </div>
    <div class="trend-months">${labels}</div>
    <p class="trend-caption ${captionClass}">${caption}</p>`;
}

/* Lineare Regression über die Monatswerte: liefert Steigung und
   Achsenabschnitt für die Trendlinie. */
function linearFit(points) {
  const n = points.length;
  if (n < 2) return null;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumXX = points.reduce((s, p) => s + p.x * p.x, 0);
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return null;
  const slope = (n * sumXY - sumX * sumY) / denom;
  return { slope, intercept: (sumY - slope * sumX) / n };
}

const THEME_KEY = 'budgetapp_theme';
const THEME_LABELS = { auto: 'Automatisch', light: 'Hell', dark: 'Dunkel' };

function getThemePreference() {
  try { return localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { return 'auto'; }
}

function applyTheme(pref) {
  if (pref === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', pref);
  document.getElementById('theme-label').textContent = THEME_LABELS[pref];
}

function cycleTheme() {
  const order = ['auto', 'light', 'dark'];
  const next = order[(order.indexOf(getThemePreference()) + 1) % order.length];
  try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* nur für diese Sitzung */ }
  applyTheme(next);
}

function setReportTab(tab) {
  state.reportTab = tab;
  document.querySelectorAll('[data-report-tab]').forEach(btn => {
    const active = btn.dataset.reportTab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('[data-report-pane]').forEach(pane => {
    pane.classList.toggle('hidden', pane.dataset.reportPane !== tab);
  });
}

function renderReportKpis(monthly) {
  const year = state.reportYear;
  const income = monthly.reduce((s, m) => s + m.income, 0);
  const expense = monthly.reduce((s, m) => s + m.expense, 0);
  const saldo = income - expense;
  const activeMonths = monthly.filter(m => m.income > 0 || m.expense > 0).length;
  const avgExpense = activeMonths > 0 ? expense / activeMonths : 0;
  const netWorthChange = getTotalNetWorthUpTo(`${year}-12-31`) - getTotalNetWorthUpTo(`${year - 1}-12-31`);
  // Auf ganze Franken gerundet, damit fünf Kacheln nebeneinander Platz haben.
  const chf = v => `CHF ${Math.round(Math.abs(v)).toLocaleString('de-CH')}`;
  const pct = v => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')} %`;
  const signed = v => `${v >= 0 ? '+' : '−'}${chf(v)}`;

  const cards = [
    { label: 'Einnahmen', value: chf(income), cls: 'positive' },
    { label: 'Ausgaben', value: chf(expense), cls: '' },
    { label: 'Sparquote', value: income > 0 ? pct((saldo / income) * 100) : '–', sub: `Saldo ${signed(saldo)}`, cls: saldo < 0 ? 'negative' : 'positive' },
    { label: 'Ø Ausgaben / Monat', value: chf(avgExpense), sub: activeMonths ? `über ${activeMonths} Monat${activeMonths === 1 ? '' : 'e'}` : '', cls: '' },
    { label: 'Vermögen', value: signed(netWorthChange), sub: `Veränderung ${year}`, cls: netWorthChange < 0 ? 'negative' : 'positive' }
  ];

  document.getElementById('report-kpis').innerHTML = cards.map(c => `
    <div class="report-kpi">
      <span class="report-kpi-label">${c.label}</span>
      <span class="report-kpi-value ${c.cls}">${c.value}</span>
      ${c.sub ? `<span class="report-kpi-sub">${c.sub}</span>` : ''}
    </div>`).join('');
}

function renderExpenseTrendChart(monthly) {
  const container = document.getElementById('report-trend-chart');

  // Monate ganz ohne Buchungen sind "keine Daten", nicht "null Ausgaben" -
  // sie würden Durchschnitt und Trend sonst verfälschen.
  const active = monthly.filter(m => m.income > 0 || m.expense > 0);

  if (active.length === 0 || active.every(m => m.expense === 0)) {
    container.innerHTML = '<p class="empty-hint">Keine Ausgaben in diesem Jahr.</p>';
    return;
  }

  const W = 360, H = 176;
  const padL = 8, padR = 8, padT = 10, padB = 6;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slot = plotW / 12;
  const barW = slot * 0.56;
  const baseY = padT + plotH;
  const maxValue = Math.max(...monthly.map(m => m.expense), 1);
  const xCenter = i => padL + slot * (i + 0.5);
  const yFor = v => baseY - (Math.min(Math.max(v, 0), maxValue) / maxValue) * plotH;

  const avg = active.reduce((s, m) => s + m.expense, 0) / active.length;

  // Neutral grau; nur Monate über dem Durchschnitt werden rot hervorgehoben.
  const bars = monthly.map((m, i) => {
    if (m.expense <= 0) return '';
    const h = Math.max((m.expense / maxValue) * plotH, 2);
    const fill = m.expense > avg + 0.005 ? 'var(--expense)' : 'var(--muted-fill)';
    return `<rect x="${(xCenter(i) - barW / 2).toFixed(1)}" y="${(baseY - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill}" opacity="0.85"></rect>`;
  }).join('');
  const avgLine = `<line x1="${padL}" y1="${yFor(avg).toFixed(1)}" x2="${W - padR}" y2="${yFor(avg).toFixed(1)}" stroke="var(--text-muted)" stroke-width="1" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"></line>`;

  const fit = linearFit(active.map(m => ({ x: m.month, y: m.expense })));
  let trendLine = '';
  let trendCaption = 'Für eine Trendlinie braucht es mindestens zwei Monate mit Buchungen.';

  if (fit) {
    const first = active[0].month;
    const last = active[active.length - 1].month;
    trendLine = `<line x1="${xCenter(first).toFixed(1)}" y1="${yFor(fit.slope * first + fit.intercept).toFixed(1)}" x2="${xCenter(last).toFixed(1)}" y2="${yFor(fit.slope * last + fit.intercept).toFixed(1)}" stroke="var(--chart-4)" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"></line>`;

    const perMonth = formatCurrency(Math.abs(fit.slope));
    if (Math.abs(fit.slope) < 0.005) {
      trendCaption = 'Trend: stabil – die Ausgaben bleiben über das Jahr etwa gleich.';
    } else if (fit.slope > 0) {
      trendCaption = `Trend: steigend – im Schnitt ${perMonth} mehr pro Monat.`;
    } else {
      trendCaption = `Trend: fallend – im Schnitt ${perMonth} weniger pro Monat.`;
    }
  }

  // Die Monatsnamen stehen bewusst als HTML unter dem SVG: im SVG würden
  // sie mitskalieren und je nach Bildschirmbreite zu gross oder zu klein.
  const labels = MONTH_SHORT.map(name => `<span>${name}</span>`).join('');

  const { gridLines, gridLabels } = buildTrendGrid(0, maxValue, W, H, padL, padR, yFor);

  const trendClass = !fit ? 'neutral' : fit.slope > 0.005 ? 'up' : fit.slope < -0.005 ? 'down' : 'neutral';

  container.innerHTML = `
    <div class="trend-plot">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Ausgaben pro Monat mit Trendlinie">
        ${gridLines}${bars}${avgLine}${trendLine}
      </svg>
      <div class="trend-grid-labels">${gridLabels}</div>
    </div>
    <div class="trend-months">${labels}</div>
    <div class="trend-legend">
      <span class="trend-legend-item"><span class="trend-swatch bar"></span>Ausgaben pro Monat</span>
      <span class="trend-legend-item"><span class="trend-swatch bar above"></span>über Durchschnitt</span>
      <span class="trend-legend-item"><span class="trend-swatch avg"></span>Durchschnitt ${formatCurrency(avg)}</span>
      <span class="trend-legend-item"><span class="trend-swatch trend"></span>Trend</span>
    </div>
    <p class="trend-caption ${trendClass}">${trendCaption}</p>`;
}

function populateReportCategoryMonthSelect() {
  const select = document.getElementById('report-category-month-select');
  if (select.dataset.populated) return;
  const options = ['<option value="all">Ganzes Jahr</option>'];
  for (let m = 0; m < 12; m++) {
    const label = monthOnlyFmt.format(new Date(2000, m, 1));
    options.push(`<option value="${m}">${label.charAt(0).toUpperCase() + label.slice(1)}</option>`);
  }
  select.innerHTML = options.join('');
  select.dataset.populated = 'true';
}

/* Kategorie × Monat für das gewählte Jahr. Zellen sind relativ zum teuersten
   Monat der jeweiligen Kategorie hinterlegt (neutral, nicht rot), sonst
   würden grosse Fixkosten alle anderen Unterschiede überdecken. */
function renderCategoryMonthMatrix() {
  const container = document.getElementById('report-category-matrix');
  const sums = {};
  data.entries.forEach(e => {
    if (e.type !== 'expense') return;
    const d = new Date(e.date + 'T00:00:00');
    if (d.getFullYear() !== state.reportYear) return;
    const key = findCategory(e.category) ? e.category : '__none__';
    (sums[key] = sums[key] || new Array(12).fill(0))[d.getMonth()] += e.amount;
  });

  if (Object.keys(sums).length === 0) {
    container.innerHTML = '<p class="empty-hint">Keine Ausgaben in diesem Jahr.</p>';
    return;
  }

  const addInto = (target, values) => values.forEach((v, i) => { target[i] += v; });
  const groups = data.categoryGroups.map(group => {
    const cats = group.categories.filter(c => sums[c.id]).map(c => ({ id: c.id, label: `${c.icon ? c.icon + ' ' : ''}${c.name}`, values: sums[c.id] }));
    const values = new Array(12).fill(0);
    cats.forEach(c => addInto(values, c.values));
    return { id: `group:${group.id}`, name: group.name, cats, values };
  }).filter(g => g.cats.length > 0);
  if (sums.__none__) groups.push({ id: '__none__', name: 'Gelöschte Kategorien', cats: [], values: sums.__none__ });

  const monthTotals = new Array(12).fill(0);
  groups.forEach(g => addInto(monthTotals, g.values));
  const sum = values => values.reduce((a, b) => a + b, 0);
  const link = (id, month) => id ? ` role="button" tabindex="0" data-category-entries="${escapeHtml(id)}" data-month="${month}"` : '';
  const cell = (v, rowMax, id, month) => {
    if (v < 0.005) return '<td class="matrix-empty">–</td>';
    const bg = rowMax ? ` style="background:rgba(var(--shade-rgb),${(0.02 + (v / rowMax) * 0.14).toFixed(3)})"` : '';
    return `<td${bg}${link(id, month)}>${formatAxisValue(v)}</td>`;
  };

  const head = `<tr><th>Kategorie</th>${MONTH_SHORT.map(m => `<th>${m}</th>`).join('')}<th>Total</th></tr>`;
  const body = groups.map(g => `
    <tr class="matrix-group"><td${link(g.id, 'all')}>${escapeHtml(g.name)}</td>${g.values.map((v, m) => cell(v, 0, g.id, m)).join('')}<td${link(g.id, 'all')}>${formatAxisValue(sum(g.values))}</td></tr>
    ${g.cats.map(c => `<tr><td${link(c.id, 'all')}>${escapeHtml(c.label)}</td>${c.values.map((v, m) => cell(v, Math.max(...c.values), c.id, m)).join('')}<td class="matrix-total"${link(c.id, 'all')}>${formatAxisValue(sum(c.values))}</td></tr>`).join('')}
  `).join('');
  const foot = `<tr><td>Total</td>${monthTotals.map(v => `<td>${v < 0.005 ? '–' : formatAxisValue(v)}</td>`).join('')}<td>${formatAxisValue(sum(monthTotals))}</td></tr>`;

  container.innerHTML = `
    <table class="matrix-table">
      <thead>${head}</thead>
      <tbody>${body}</tbody>
      <tfoot>${foot}</tfoot>
    </table>
    <p class="matrix-hint">Beträge in CHF, gerundet. Dunklere Zellen = teurere Monate innerhalb der Kategorie. Kategorie oder Betrag antippen zeigt die Ausgaben.</p>`;
}

function getExpenseTotalsByCategory(year, monthFilter) {
  const totals = {};
  data.entries.forEach(e => {
    if (e.type !== 'expense') return;
    const d = new Date(e.date + 'T00:00:00');
    if (d.getFullYear() !== year) return;
    if (monthFilter !== 'all' && d.getMonth() !== parseInt(monthFilter, 10)) return;
    totals[e.category] = (totals[e.category] || 0) + e.amount;
  });
  return totals;
}

function renderReportCategoryTable() {
  populateReportCategoryMonthSelect();
  const monthFilter = document.getElementById('report-category-month-select').value;
  const container = document.getElementById('report-category-list');
  const totals = getExpenseTotalsByCategory(state.reportYear, monthFilter);
  const prevTotals = getExpenseTotalsByCategory(state.reportYear - 1, monthFilter);
  const hasPrev = Object.keys(prevTotals).length > 0;

  const items = Object.entries(totals)
    .map(([categoryId, value]) => ({ id: categoryId, name: getCategoryDisplayName(categoryId), value, prev: prevTotals[categoryId] || 0 }))
    .sort((a, b) => b.value - a.value);

  if (items.length === 0) {
    container.innerHTML = '<p class="empty-hint">Keine Ausgaben in diesem Zeitraum.</p>';
    return;
  }

  const total = items.reduce((s, i) => s + i.value, 0);
  const prevTotal = Object.values(prevTotals).reduce((s, v) => s + v, 0);
  const maxValue = Math.max(...items.map(i => i.value), 1);

  // Mehr ausgegeben als im Vorjahr = rot (Warnsignal), weniger = grün.
  const delta = (value, prev) => {
    if (!hasPrev) return '';
    if (prev < 0.005) return '<span class="cat-delta new">neu</span>';
    const change = ((value - prev) / prev) * 100;
    if (Math.abs(change) < 0.5) return '<span class="cat-delta">± 0 %</span>';
    const cls = change > 0 ? 'up' : 'down';
    return `<span class="cat-delta ${cls}">${change > 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(0)} %</span>`;
  };

  const rows = items.map((item, i) => {
    const share = total > 0 ? (item.value / total) * 100 : 0;
    const widthPct = Math.max((item.value / maxValue) * 100, 2);
    return `
      <div class="bar-list-row" role="button" tabindex="0" data-category-entries="${escapeHtml(item.id)}" data-month="${monthFilter}">
        <div class="bar-list-top">
          <span class="bar-list-name">${escapeHtml(item.name)}</span>
          <span class="bar-list-value">${formatCurrency(item.value)} <span class="bar-list-share">${share.toFixed(1).replace('.', ',')} %</span></span>
        </div>
        <div class="bar-list-track">
          <div class="bar-list-fill" style="width:${widthPct}%;background:${CHART_COLORS[i % CHART_COLORS.length]}"></div>
        </div>
        ${delta(item.value, item.prev)}
      </div>`;
  }).join('');

  const periodLabel = monthFilter === 'all'
    ? String(state.reportYear)
    : `${monthOnlyFmt.format(new Date(state.reportYear, parseInt(monthFilter, 10), 1)).replace(/^./, c => c.toUpperCase())} ${state.reportYear}`;
  const prevNote = hasPrev
    ? `Vorjahr: ${formatCurrency(prevTotal)} ${delta(total, prevTotal)}`
    : 'Kein Vorjahresvergleich – für das Vorjahr sind keine Ausgaben erfasst.';

  container.innerHTML = `
    <div class="bar-list">${rows}</div>
    <div class="cat-total">
      <span>Total ${periodLabel}</span>
      <strong>${formatCurrency(total)}</strong>
    </div>
    <p class="cat-prev-note">${prevNote}</p>`;
}

/* Einzelne Ausgaben einer Kategorie im Auswertungsjahr, month = 'all' oder
   Monatsindex. categoryId kann auch 'group:<id>' (ganze Gruppe) oder
   '__none__' (alle gelöschten Kategorien zusammen) sein. */
let categoryEntriesFilter = null;

function openCategoryEntriesModal(categoryId, month) {
  categoryEntriesFilter = { categoryId, year: state.reportYear, month };
  renderCategoryEntriesModal();
  openModal('category-entries-modal');
  document.querySelector('#category-entries-modal .modal').scrollTop = 0;
}

function renderCategoryEntriesModal() {
  if (!categoryEntriesFilter) return;
  const { categoryId, year, month } = categoryEntriesFilter;
  const prefix = month === 'all' ? `${year}-` : `${year}-${String(Number(month) + 1).padStart(2, '0')}-`;
  const group = data.categoryGroups.find(g => `group:${g.id}` === categoryId);
  const matches = (e) => {
    if (categoryId === '__none__') return !findCategory(e.category);
    if (group) return group.categories.some(c => c.id === e.category);
    return e.category === categoryId;
  };
  const entries = data.entries
    .filter(e => e.type === 'expense' && e.date.startsWith(prefix) && matches(e))
    .sort((a, b) => b.date.localeCompare(a.date));
  const sum = list => list.reduce((s, e) => s + e.amount, 0);
  const monthName = m => monthOnlyFmt.format(new Date(year, m, 1));

  document.getElementById('category-entries-title').textContent =
    categoryId === '__none__' ? 'Gelöschte Kategorien' : group ? group.name : getCategoryDisplayName(categoryId);
  document.getElementById('category-entries-summary').innerHTML = `
    <span>${month === 'all' ? year : `${monthName(Number(month))} ${year}`} · ${entries.length} ${entries.length === 1 ? 'Ausgabe' : 'Ausgaben'}</span>
    <strong>${formatCurrency(sum(entries))}</strong>`;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const byMonth = new Map();
  entries.forEach(e => {
    const m = Number(e.date.slice(5, 7)) - 1;
    if (!byMonth.has(m)) byMonth.set(m, []);
    byMonth.get(m).push(e);
  });
  document.getElementById('category-entries-list').innerHTML = entries.length === 0
    ? '<p class="empty-hint">Keine Ausgaben in diesem Zeitraum.</p>'
    : [...byMonth].map(([m, list]) => `
      ${month === 'all' ? `<div class="category-entries-month"><span>${monthName(m)}</span><span>${formatCurrency(sum(list))}</span></div>` : ''}
      ${list.map(e => renderEntryRow(e, todayStr)).join('')}`).join('');
}

function render() {
  renderCategoryEntriesModal();
  renderMonthLabel();
  const entries = getEntriesForCurrentMonth();
  renderSummary(entries);
  renderEntries(getFilteredEntries(entries));
  renderAccountBalancesPanel();
  renderHero(entries);
  renderBackupReminder();
  renderReconcileReminder();
  renderMonthForecast(entries);
  renderPartnerPanel();
  renderPartnerModal();
  renderBudgetStatusPanel(entries);
  renderChart(entries);
  if (state.view === 'budget') renderBudgetView();
  if (state.view === 'accounts') renderAccountsView();
  if (state.view === 'report') renderReportView();
  if (state.view === 'depot') renderDepotView();
  if (state.view === 'forecast') renderForecastView();
}

function setView(view) {
  state.view = view;
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });
  const moreViews = ['accounts', 'depot', 'forecast', 'report'];
  document.querySelectorAll('.bottom-tab').forEach(btn => {
    const active = btn.dataset.view ? btn.dataset.view === view : moreViews.includes(view);
    btn.classList.toggle('active', active);
  });
  document.querySelector('.content').classList.toggle('hidden', view !== 'overview');
  document.getElementById('capture-view').classList.toggle('hidden', view !== 'capture');
  document.getElementById('budget-view').classList.toggle('hidden', view !== 'budget');
  document.getElementById('accounts-view').classList.toggle('hidden', view !== 'accounts');
  document.getElementById('depot-view').classList.toggle('hidden', view !== 'depot');
  document.getElementById('forecast-view').classList.toggle('hidden', view !== 'forecast');
  document.getElementById('report-view').classList.toggle('hidden', view !== 'report');
  document.querySelector('.month-nav').classList.toggle('hidden', view === 'report' || view === 'forecast');
  document.querySelector('.summary').classList.toggle('hidden', view === 'overview' || view === 'budget' || view === 'report' || view === 'depot' || view === 'forecast');
  if (view === 'budget') renderBudgetView();
  if (view === 'accounts') renderAccountsView();
  if (view === 'report') renderReportView();
  if (view === 'depot') renderDepotView();
  if (view === 'forecast') renderForecastView();
  if (view === 'capture') { populateEntryFilters(); renderEntries(getFilteredEntries(getEntriesForCurrentMonth())); }
}

function populateCategorySelect(type, selectId) {
  const select = document.getElementById(selectId || 'entry-category');
  if (type === 'expense') {
    select.innerHTML = data.categoryGroups.map(group => {
      const options = group.categories.map(c => `<option value="${c.id}">${c.icon ? c.icon + ' ' : ''}${escapeHtml(c.name)}</option>`).join('');
      return `<optgroup label="${escapeHtml(group.name)}">${options}</optgroup>`;
    }).join('');
  } else {
    select.innerHTML = data.incomeCategories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  }
}

function populateAccountSelect(selectId) {
  const select = document.getElementById(selectId || 'entry-account');
  select.innerHTML = data.accounts.map(a => `<option value="${a.id}">${escapeHtml(a.name)}</option>`).join('');
}

function getAllLabels() {
  const labels = new Set(data.entries.map(e => e.label).filter(Boolean));
  return Array.from(labels).sort((a, b) => a.localeCompare(b, 'de'));
}

function populateLabelOptions() {
  const datalist = document.getElementById('label-options');
  datalist.innerHTML = getAllLabels().map(l => `<option value="${escapeHtml(l)}">`).join('');
}

/* Liest den Schalter "Geteilt" aus; null = normale Ausgabe oder Einnahme. */
function readEntrySplit() {
  if (state.currentType !== 'expense' || !document.getElementById('entry-split').checked) return null;
  const total = parseFloat(document.getElementById('entry-amount').value) || 0;
  const rawPercent = parseFloat(document.getElementById('entry-split-percent').value);
  const percent = Math.min(Math.max(isNaN(rawPercent) ? 50 : rawPercent, 0), 100);
  return buildSplit(total, percent, document.getElementById('entry-split-payer').value);
}

function updateEntrySplitUi() {
  const split = readEntrySplit();
  const partnerPaid = !!split && split.paidBy === 'partner';
  const account = document.getElementById('entry-account');
  document.getElementById('entry-split-row').classList.toggle('hidden', state.currentType !== 'expense');
  document.getElementById('entry-split-fields').classList.toggle('hidden', !split);
  document.getElementById('entry-amount-label').textContent = split ? 'Gesamtbetrag (CHF)' : 'Betrag (CHF)';
  // Hat die Freundin bezahlt, ist kein eigenes Konto betroffen.
  document.getElementById('entry-account-field').classList.toggle('hidden', partnerPaid);
  account.disabled = partnerPaid;
  if (!partnerPaid && !account.value && data.accounts.length) account.value = data.accounts[0].id;
  if (split) {
    document.getElementById('entry-split-hint').textContent =
      `Dein Anteil ${formatCurrency(roundCents(split.total - split.partnerShare))} · ${PARTNER} ${formatCurrency(split.partnerShare)}`;
  }
  updateEntryBudgetHint();
}

/* Zeigt beim Erfassen einer Ausgabe live, wie viel Budget der Kategorie im
   Monat des Buchungsdatums nach dieser Ausgabe noch übrig ist. */
function updateEntryBudgetHint() {
  const el = document.getElementById('entry-budget-hint');
  const categoryId = document.getElementById('entry-category').value;
  const dateStr = document.getElementById('entry-date').value;
  const hide = () => { el.classList.add('hidden'); el.className = 'entry-budget-hint hidden'; };
  if (state.currentType !== 'expense' || !categoryId || !dateStr) return hide();

  const [year, monthNum] = dateStr.split('-').map(Number);
  const month = monthNum - 1;
  const available = getBudget(categoryId, year, month) + getRolloverForMonth(categoryId, year, month);
  if (available <= 0) return hide();

  const editId = document.getElementById('entry-id').value;
  const key = monthKey(year, month);
  const spent = data.entries
    .filter(e => e.type === 'expense' && e.category === categoryId && e.id !== editId && e.date.slice(0, 7) === key)
    .reduce((s, e) => s + e.amount, 0);
  const split = readEntrySplit();
  const amount = split ? split.total - split.partnerShare : parseFloat(document.getElementById('entry-amount').value) || 0;
  const after = spent + amount;
  const remaining = available - after;
  const pct = Math.round((after / available) * 100);
  const name = getCategoryName(categoryId);

  let level = 'ok';
  let text = `${name}: danach noch ${formatCurrency(remaining)} von ${formatCurrency(available)} verfügbar.`;
  if (remaining < -0.005) {
    level = 'over';
    text = `Damit überziehst du ${name} um ${formatCurrency(-remaining)} (${pct} % des Budgets).`;
  } else if (pct >= 80) {
    level = 'warn';
    text = `Achtung: ${name} ist damit zu ${pct} % aufgebraucht – noch ${formatCurrency(remaining)} übrig.`;
  }
  el.textContent = text;
  el.className = `entry-budget-hint ${level}`;
}

function setEntryType(type) {
  state.currentType = type;
  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.type === type);
  });
  populateCategorySelect(type);
  updateEntrySplitUi();
}

function openEntryModal(entryId) {
  const form = document.getElementById('entry-form');
  form.reset();
  const deleteBtn = document.getElementById('btn-delete-entry');
  populateAccountSelect();
  populateLabelOptions();

  const recurringRow = document.getElementById('entry-recurring-row');
  const recurringHint = document.getElementById('entry-recurring-hint');
  document.getElementById('entry-recurring').checked = false;

  if (entryId) {
    const entry = data.entries.find(e => e.id === entryId);
    if (!entry) return;
    document.getElementById('entry-modal-title').textContent = 'Eintrag bearbeiten';
    document.getElementById('entry-id').value = entry.id;
    setEntryType(entry.type);
    document.getElementById('entry-amount').value = entry.split ? entry.split.total : entry.amount;
    document.getElementById('entry-split').checked = !!entry.split;
    if (entry.split) {
      document.getElementById('entry-split-percent').value = entry.split.percent;
      document.getElementById('entry-split-payer').value = entry.split.paidBy;
    }
    document.getElementById('entry-category').value = entry.category;
    document.getElementById('entry-account').value = entry.account || '';
    document.getElementById('entry-date').value = entry.date;
    document.getElementById('entry-label').value = entry.label || '';
    document.getElementById('entry-note').value = entry.note || '';
    deleteBtn.classList.remove('hidden');
    recurringRow.classList.add('hidden');
    recurringHint.classList.toggle('hidden', !entry.recurringId);
  } else {
    document.getElementById('entry-modal-title').textContent = 'Eintrag hinzufügen';
    document.getElementById('entry-id').value = '';
    setEntryType('expense');
    const d = new Date(state.year, state.month, Math.min(today.getDate(), new Date(state.year, state.month + 1, 0).getDate()));
    document.getElementById('entry-date').value = d.toISOString().slice(0, 10);
    deleteBtn.classList.add('hidden');
    recurringRow.classList.remove('hidden');
    recurringHint.classList.add('hidden');
  }

  updateEntrySplitUi();
  openModal('entry-modal');
}

function handleEntryFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('entry-id').value;
  const total = parseFloat(document.getElementById('entry-amount').value);
  const split = readEntrySplit();
  const amount = split ? roundCents(total - split.partnerShare) : total;
  const partnerPaid = !!split && split.paidBy === 'partner';
  const category = document.getElementById('entry-category').value;
  const account = partnerPaid ? '' : document.getElementById('entry-account').value;
  const date = document.getElementById('entry-date').value;
  const label = document.getElementById('entry-label').value.trim();
  const note = document.getElementById('entry-note').value.trim();

  if (!total || total <= 0 || !category || (!account && !partnerPaid) || !date) return;

  const typeLabel = state.currentType === 'income' ? 'Einnahme' : 'Ausgabe';
  const catLabel = state.currentType === 'expense' ? getCategoryName(category) : category;
  const isRecurring = !id && document.getElementById('entry-recurring').checked;
  const amountText = split ? `${formatCurrency(total)}, geteilt` : formatCurrency(total);
  const splitField = split ? { split } : {};

  if (id) {
    mutate(`${typeLabel} "${catLabel}" bearbeitet (${amountText})`, () => {
      const entry = data.entries.find(x => x.id === id);
      delete entry.split;
      Object.assign(entry, { type: state.currentType, amount, category, account, date, label, note, ...splitField });
    });
  } else if (isRecurring) {
    mutate(`Wiederkehrende ${typeLabel} "${catLabel}" angelegt (${amountText}, monatlich)`, () => {
      const recurringId = uid();
      const day = new Date(date + 'T00:00:00').getDate();
      data.recurring.push({
        id: recurringId, type: state.currentType, amount, category, account, label, note,
        dayOfMonth: day, startMonth: date.slice(0, 7), active: true,
        ...(split ? { split: { ...split } } : {})
      });
      data.entries.push({ id: uid(), type: state.currentType, amount, category, account, date, label, note, recurringId, ...splitField });
    });
  } else {
    mutate(`${typeLabel} "${catLabel}" hinzugefügt (${amountText})`, () => {
      data.entries.push({ id: uid(), type: state.currentType, amount, category, account, date, label, note, ...splitField });
    });
  }

  closeModal('entry-modal');
}

function deleteCurrentEntry() {
  const id = document.getElementById('entry-id').value;
  if (!id) return;
  const entry = data.entries.find(e => e.id === id);
  if (!entry) return;
  const typeLabel = entry.type === 'income' ? 'Einnahme' : 'Ausgabe';
  const catLabel = getEntryCategoryLabel(entry);
  mutate(`${typeLabel} "${catLabel}" gelöscht (${formatCurrency(entry.amount)})`, () => {
    data.entries = data.entries.filter(e => e.id !== id);
  });
  closeModal('entry-modal');
}

function renderSettings() {
  const list = document.getElementById('category-list-income');
  list.innerHTML = data.incomeCategories.map(cat => `
    <li>
      <span>${escapeHtml(cat)}</span>
      <button type="button" data-remove-income-category="${escapeHtml(cat)}" aria-label="Kategorie löschen">✕</button>
    </li>`).join('');

  list.querySelectorAll('[data-remove-income-category]').forEach(btn => {
    btn.addEventListener('click', () => removeIncomeCategory(btn.dataset.removeIncomeCategory));
  });
}

function addIncomeCategory(name) {
  name = name.trim();
  if (!name) return;
  if (data.incomeCategories.includes(name)) return;
  mutate(`Kategorie "${name}" hinzugefügt`, () => {
    data.incomeCategories.push(name);
  });
  renderSettings();
}

function removeIncomeCategory(name) {
  mutate(`Kategorie "${name}" gelöscht`, () => {
    data.incomeCategories = data.incomeCategories.filter(c => c !== name);
  });
  renderSettings();
}

function renderRecentMoves() {
  const list = document.getElementById('recent-moves-list');
  const moves = data.recentMoves || [];
  if (moves.length === 0) {
    list.innerHTML = '<p class="empty-hint">Keine Änderungen bisher.</p>';
    return;
  }
  list.innerHTML = moves.map(m => `
    <li>
      <span class="move-desc">${escapeHtml(m.description)}</span>
      <span class="move-time">${timeFmt.format(new Date(m.time))}</span>
    </li>`).join('');
}

function getRecurringLabel(r) {
  const catLabel = r.type === 'expense' ? getCategoryDisplayName(r.category) : r.category;
  return catLabel;
}

function getRecurringAccountLabel(r) {
  if (!r.split) return getAccountName(r.account);
  const payer = r.split.paidBy === 'me' ? getAccountName(r.account) : `${PARTNER} bezahlt`;
  return `${payer} · geteilt, total ${formatAmountCompact(r.split.total)}`;
}

function renderRecurringList() {
  const container = document.getElementById('recurring-list');
  const items = data.recurring || [];
  if (items.length === 0) {
    container.innerHTML = '<p class="empty-hint">Noch keine wiederkehrenden Buchungen angelegt.</p>';
    return;
  }

  container.innerHTML = items.map(r => {
    const sign = r.type === 'income' ? '+' : '−';
    const accountName = getRecurringAccountLabel(r);
    return `
      <div class="recurring-item ${r.active ? '' : 'paused'}" data-id="${r.id}">
        <div class="recurring-info">
          <span class="recurring-name">${escapeHtml(getRecurringLabel(r))}</span>
          <span class="recurring-meta">Jeden ${r.dayOfMonth}. · ${escapeHtml(accountName)}${r.active ? '' : ' · pausiert'}</span>
        </div>
        <span class="recurring-amount ${r.type}">${sign} ${formatCurrency(r.amount)}</span>
        <div class="recurring-actions">
          <button type="button" class="icon-btn small" data-toggle-recurring="${r.id}" title="${r.active ? 'Pausieren' : 'Fortsetzen'}">${r.active ? '⏸' : '▶'}</button>
          <button type="button" class="icon-btn small" data-delete-recurring="${r.id}" aria-label="Löschen">✕</button>
        </div>
      </div>`;
  }).join('');

  container.querySelectorAll('[data-toggle-recurring]').forEach(btn => {
    btn.addEventListener('click', () => toggleRecurringActive(btn.dataset.toggleRecurring));
  });
  container.querySelectorAll('[data-delete-recurring]').forEach(btn => {
    btn.addEventListener('click', () => openEndRecurringModal(btn.dataset.deleteRecurring));
  });
}

function toggleRecurringActive(id) {
  const r = data.recurring.find(x => x.id === id);
  if (!r) return;
  mutate(`Wiederkehrende Buchung "${getRecurringLabel(r)}" ${r.active ? 'pausiert' : 'fortgesetzt'}`, () => {
    r.active = !r.active;
  });
  renderRecurringList();
}

function openEndRecurringModal(id) {
  const r = data.recurring.find(x => x.id === id);
  if (!r) return;
  const accountName = getRecurringAccountLabel(r);
  document.getElementById('end-recurring-form').dataset.recurringId = id;
  document.getElementById('end-recurring-info').textContent =
    `${getRecurringLabel(r)} · Jeden ${r.dayOfMonth}. · ${accountName}`;
  document.getElementById('end-recurring-date').value = new Date().toISOString().slice(0, 10);
  openModal('end-recurring-modal');
}

function handleEndRecurringSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('end-recurring-form').dataset.recurringId;
  const fromDate = document.getElementById('end-recurring-date').value;
  const r = data.recurring.find(x => x.id === id);
  if (!r || !fromDate) return;

  const label = getRecurringLabel(r);
  const removedCount = data.entries.filter(e => e.recurringId === id && e.date >= fromDate).length;
  const dateStr = dateFmt.format(new Date(fromDate + 'T00:00:00'));

  mutate(`Wiederkehrende Buchung "${label}" ab ${dateStr} gelöscht (${removedCount} Buchung${removedCount === 1 ? '' : 'en'} entfernt)`, () => {
    // Frühere, bereits erfasste Buchungen bleiben als normale Einträge stehen -
    // nur ab dem gewählten Datum wird sowohl Historie als auch künftige
    // Erzeugung entfernt.
    data.entries = data.entries.filter(e => !(e.recurringId === id && e.date >= fromDate));
    data.recurring = data.recurring.filter(x => x.id !== id);
  });

  closeModal('end-recurring-modal');
  renderRecurringList();
}

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

const BACKUP_KEY = 'budgetapp_last_backup';
const BACKUP_SNOOZE_KEY = 'budgetapp_backup_snooze';
const BACKUP_INTERVAL_DAYS = 14;
const BACKUP_FILE_NAME = 'budget-app-sicherung.json';

function readPref(key) {
  try { return localStorage.getItem(key); } catch (e) { return null; }
}

function writePref(key, value) {
  try { localStorage.setItem(key, value); } catch (e) { /* nur für diese Sitzung */ }
}

function daysSince(iso) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

function downloadBackup(json) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = BACKUP_FILE_NAME;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* Auf dem Handy über das Teilen-Menü ("In Dateien sichern" → iCloud Drive),
   immer unter demselben Dateinamen, damit es eine Sicherungsdatei bleibt.
   Am Computer bietet das Teilen-Menü kein Speichern in Dateien an, dort
   wird die Datei normal heruntergeladen. */
async function exportData() {
  const json = JSON.stringify(data, null, 2);
  const file = new File([json], BACKUP_FILE_NAME, { type: 'application/json' });
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Budget-App Sicherung' });
      markBackupDone();
    } catch (err) {
      if (err.name !== 'AbortError') { downloadBackup(json); markBackupDone(); }
    }
    return;
  }
  downloadBackup(json);
  markBackupDone();
}

function markBackupDone() {
  writePref(BACKUP_KEY, new Date().toISOString());
  renderBackupReminder();
}

function renderBackupReminder() {
  const last = readPref(BACKUP_KEY);
  document.getElementById('backup-last').textContent = last ? `zuletzt ${dateFmt.format(new Date(last))}` : 'noch nie gesichert';

  const el = document.getElementById('backup-reminder');
  const snoozeUntil = readPref(BACKUP_SNOOZE_KEY);
  const due = !last || daysSince(last) >= BACKUP_INTERVAL_DAYS;
  const snoozed = snoozeUntil && Date.now() < new Date(snoozeUntil).getTime();
  if (data.entries.length === 0 || !due || snoozed) {
    el.classList.add('hidden');
    return;
  }
  document.getElementById('backup-reminder-text').textContent = last
    ? `Letzte Sicherung vor ${daysSince(last)} Tagen. Sichere deine Daten in iCloud Drive, damit nichts verloren geht.`
    : 'Deine Daten sind noch nicht gesichert. Sichere sie in iCloud Drive, damit nichts verloren geht.';
  el.classList.remove('hidden');
}

function snoozeBackupReminder() {
  writePref(BACKUP_SNOOZE_KEY, new Date(Date.now() + 3 * 86400000).toISOString());
  renderBackupReminder();
}

function csvEscape(value) {
  const str = String(value);
  if (str.includes(';') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function exportEntriesAsCsv() {
  const header = ['Datum', 'Typ', 'Kategorie', 'Konto', 'Label', 'Notiz', 'Betrag (CHF)', 'Gesamtbetrag (CHF)', `Anteil ${PARTNER} (CHF)`, 'Bezahlt von'];

  const rows = data.entries
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(e => {
      const typeLabel = e.type === 'income' ? 'Einnahme' : e.type === 'transfer' ? 'Transfer' : e.type === 'settlement' ? 'Ausgleich' : e.type === 'adjustment' ? 'Korrektur' : 'Ausgabe';
      const categoryLabel = getEntryCategoryLabel(e);
      const accountLabel = e.account ? getAccountName(e.account) : '';
      const signedAmount = e.type === 'expense' || ((e.type === 'settlement' || e.type === 'adjustment') && e.direction === 'out') ? -e.amount : e.amount;
      const num = v => v.toFixed(2).replace('.', ',');
      const amountStr = num(signedAmount);
      const splitCols = e.split ? [num(e.split.total), num(e.split.partnerShare), e.split.paidBy === 'me' ? 'mir' : PARTNER] : ['', '', ''];
      return [e.date, typeLabel, categoryLabel, accountLabel, e.label || '', e.note || '', amountStr, ...splitCols];
    });

  const csvLines = [header, ...rows].map(row => row.map(csvEscape).join(';'));
  const csvContent = '﻿' + csvLines.join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `budget-app-eintraege-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function isValidImportedData(obj) {
  return obj && Array.isArray(obj.categoryGroups) && Array.isArray(obj.entries) && Array.isArray(obj.incomeCategories);
}

/* ===================== Bank-CSV-Import ===================== */

const bankImport = { rows: [], header: [], dataStart: 0, items: [] };

function detectCsvDelimiter(text) {
  const lines = text.split(/\r?\n/).slice(0, 25);
  const score = d => lines.reduce((s, l) => s + (l.split(d).length - 1), 0);
  return [';', '\t', ','].reduce((best, d) => (score(d) > score(best) ? d : best), ';');
}

function parseCsv(text, delimiter) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== ''));
}

function parseBankDate(value) {
  const v = (value || '').trim();
  let m = v.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})/);
  if (m) {
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return `${year}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

/* Versteht 1'234.50, 1’234.50, -45,20, 1.234,50, 45.20- und "CHF 12.00". */
function parseBankAmount(value) {
  let v = (value || '').replace(/[A-Za-z\s'’ ]/g, '');
  if (!v) return NaN;
  let negative = false;
  if (v.endsWith('-')) { negative = true; v = v.slice(0, -1); }
  if (v.startsWith('-')) { negative = !negative; v = v.slice(1); }
  if (v.startsWith('+')) v = v.slice(1);
  const lastComma = v.lastIndexOf(','), lastDot = v.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    v = lastComma > lastDot ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, '');
  } else if (lastComma > -1) {
    v = /,\d{1,2}$/.test(v) ? v.replace(',', '.') : v.replace(/,/g, '');
  }
  const n = parseFloat(v);
  return isNaN(n) ? NaN : (negative ? -n : n);
}

function guessBankColumns(header, sample) {
  const find = patterns => {
    for (const p of patterns) {
      const i = header.findIndex(h => p.test(h));
      if (i > -1) return i;
    }
    return -1;
  };
  const cols = {
    date: find([/buchungsdatum/i, /buchungstag/i, /^datum$/i, /datum/i, /date/i, /valuta/i]),
    text: find([/buchungstext/i, /beschreibung/i, /avisierungstext/i, /mitteilung/i, /details/i, /empf[äa]nger/i, /description/i, /text/i]),
    amount: find([/^betrag/i, /amount/i, /betrag/i]),
    debit: find([/belastung/i, /lastschrift/i, /^soll/i, /debit/i, /ausgang/i]),
    credit: find([/gutschrift/i, /^haben/i, /credit/i, /eingang/i])
  };
  // Ohne erkennbare Überschrift: nach Inhalt raten.
  const ratio = (i, fn) => sample.filter(r => fn(r[i])).length / Math.max(sample.length, 1);
  const width = Math.max(...sample.map(r => r.length), header.length);
  if (cols.date < 0) {
    for (let i = 0; i < width; i++) if (ratio(i, v => parseBankDate(v)) > 0.7) { cols.date = i; break; }
  }
  if (cols.amount < 0 && cols.debit < 0 && cols.credit < 0) {
    for (let i = 0; i < width; i++) if (i !== cols.date && ratio(i, v => !isNaN(parseBankAmount(v)) && /\d/.test(v || '')) > 0.7) { cols.amount = i; break; }
  }
  if (cols.text < 0) {
    let best = -1, bestLen = 0;
    for (let i = 0; i < width; i++) {
      if ([cols.date, cols.amount, cols.debit, cols.credit].includes(i)) continue;
      const len = sample.reduce((s, r) => s + (r[i] || '').length, 0);
      if (len > bestLen) { best = i; bestLen = len; }
    }
    cols.text = best;
  }
  if (cols.amount > -1) { cols.debit = -1; cols.credit = -1; }
  return cols;
}

function textKeys(text) {
  const words = (text || '').toLowerCase().replace(/[^a-zäöüéèàç ]+/g, ' ').split(/\s+/).filter(w => w.length >= 3);
  return words.length ? [words.slice(0, 2).join(' '), words[0]] : [];
}

/* Lernt aus bisherigen Buchungen: gleicher Anfang der Notiz → gleiche Kategorie. */
function buildCategoryIndex() {
  const index = { expense: {}, income: {} };
  [...data.entries].sort((a, b) => a.date.localeCompare(b.date)).forEach(e => {
    if (e.type !== 'expense' && e.type !== 'income') return;
    textKeys(e.note).forEach(k => { index[e.type][k] = e.category; });
  });
  return index;
}

function fallbackCategory(type) {
  if (type === 'income') return data.incomeCategories[0] || '';
  const all = getAllCategoriesFlat();
  const other = all.find(c => /sonstig/i.test(c.name));
  return (other || all[0] || {}).id || '';
}

function readBankColumns() {
  const val = id => parseInt(document.getElementById(id).value, 10);
  return { date: val('bank-col-date'), text: val('bank-col-text'), amount: val('bank-col-amount'), debit: val('bank-col-debit'), credit: val('bank-col-credit') };
}

function buildBankImportItems() {
  const cols = readBankColumns();
  const accountId = document.getElementById('bank-import-account').value;
  const index = buildCategoryIndex();
  const items = [];
  bankImport.rows.slice(bankImport.dataStart).forEach(r => {
    const date = parseBankDate(r[cols.date]);
    if (!date) return;
    let amount;
    if (cols.amount > -1) amount = parseBankAmount(r[cols.amount]);
    else {
      const debit = Math.abs(parseBankAmount(r[cols.debit]));
      const credit = Math.abs(parseBankAmount(r[cols.credit]));
      amount = !isNaN(credit) && credit > 0 ? credit : (!isNaN(debit) && debit > 0 ? -debit : NaN);
    }
    if (isNaN(amount) || Math.abs(amount) < 0.005) return;
    const type = amount < 0 ? 'expense' : 'income';
    const value = Math.round(Math.abs(amount) * 100) / 100;
    const text = (cols.text > -1 ? r[cols.text] || '' : '').replace(/\s+/g, ' ').slice(0, 120);
    const learned = textKeys(text).map(k => index[type][k]).find(Boolean);
    const duplicate = data.entries.some(e => e.type !== 'adjustment' && e.account === accountId && e.date === date && Math.abs(getEntryAccountDelta(e, accountId) - amount) < 0.006);
    items.push({ date, type, amount: value, text, category: learned || fallbackCategory(type), learned: !!learned, duplicate, selected: !duplicate });
  });
  bankImport.items = items;
}

function categoryOptionsHtml(type, selected) {
  if (type === 'income') {
    return data.incomeCategories.map(c => `<option value="${escapeHtml(c)}"${c === selected ? ' selected' : ''}>${escapeHtml(c)}</option>`).join('');
  }
  return data.categoryGroups.map(g => `<optgroup label="${escapeHtml(g.name)}">${
    g.categories.map(c => `<option value="${c.id}"${c.id === selected ? ' selected' : ''}>${c.icon ? c.icon + ' ' : ''}${escapeHtml(c.name)}</option>`).join('')
  }</optgroup>`).join('');
}

function renderBankImportList() {
  const list = document.getElementById('bank-import-list');
  const items = bankImport.items;
  const dupes = items.filter(i => i.duplicate).length;
  const learned = items.filter(i => i.learned).length;
  document.getElementById('bank-import-summary').textContent = items.length === 0
    ? 'Keine Buchungen erkannt. Bitte oben die Spalten für Datum und Betrag prüfen.'
    : `${items.length} Buchungen erkannt · ${learned} Kategorien aus früheren Buchungen vorgeschlagen${dupes ? ` · ${dupes} schon erfasst (abgewählt)` : ''}`;

  list.innerHTML = items.map((it, i) => `
    <div class="bank-row${it.duplicate ? ' duplicate' : ''}">
      <input type="checkbox" data-bank-select="${i}"${it.selected ? ' checked' : ''} aria-label="Buchung auswählen">
      <div class="bank-row-main">
        <span class="bank-row-text">${escapeHtml(it.text || '(ohne Text)')}</span>
        <span class="bank-row-meta">${dateFmt.format(new Date(it.date + 'T00:00:00'))}${it.duplicate ? ' · schon erfasst' : ''}</span>
      </div>
      <span class="bank-row-amount ${it.type}">${it.type === 'income' ? '+' : '−'} ${formatAmountCompact(it.amount)}</span>
      <select class="bank-row-category${it.learned ? ' learned' : ''}" data-bank-category="${i}">${categoryOptionsHtml(it.type, it.category)}</select>
    </div>`).join('');

  list.querySelectorAll('[data-bank-select]').forEach(cb => cb.addEventListener('change', () => {
    items[cb.dataset.bankSelect].selected = cb.checked;
    updateBankImportButton();
  }));
  list.querySelectorAll('[data-bank-category]').forEach(sel => sel.addEventListener('change', () => {
    items[sel.dataset.bankCategory].category = sel.value;
    sel.classList.remove('learned');
  }));
  updateBankImportButton();
}

function updateBankImportButton() {
  const count = bankImport.items.filter(i => i.selected).length;
  const btn = document.getElementById('btn-bank-import-confirm');
  btn.textContent = `${count} ${count === 1 ? 'Buchung' : 'Buchungen'} importieren`;
  btn.disabled = count === 0;
  document.getElementById('bank-import-all').checked = count > 0 && count === bankImport.items.length;
}

function refreshBankImport() {
  buildBankImportItems();
  renderBankImportList();
}

function handleBankCsvFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let text = String(reader.result || '').replace(/^﻿/, '');
    // Manche Banken liefern Windows-1252 statt UTF-8: dann erneut einlesen.
    if (text.includes('�')) {
      const retry = new FileReader();
      retry.onload = () => startBankImport(String(retry.result || ''));
      retry.readAsText(file, 'windows-1252');
      return;
    }
    startBankImport(text);
  };
  reader.readAsText(file, 'utf-8');
}

function startBankImport(text) {
  const rows = parseCsv(text, detectCsvDelimiter(text));
  if (rows.length === 0) {
    alert('Die Datei enthält keine lesbaren Zeilen.');
    return;
  }
  // Überschriftszeile: erste Zeile mit "Datum"/"Date", davor stehen oft Kontoangaben.
  let headerIndex = rows.slice(0, 40).findIndex(r => r.some(c => /datum|date|buchungstag|valuta/i.test(c)) && r.length >= 3);
  const header = headerIndex > -1 ? rows[headerIndex] : [];
  bankImport.rows = rows;
  bankImport.dataStart = headerIndex + 1;
  const sample = rows.slice(bankImport.dataStart, bankImport.dataStart + 30);
  const width = Math.max(header.length, ...sample.map(r => r.length));
  const names = Array.from({ length: width }, (_, i) => header[i] || `Spalte ${i + 1}`);
  const cols = guessBankColumns(names, sample);

  const options = (selected, allowNone) => (allowNone ? `<option value="-1"${selected < 0 ? ' selected' : ''}>–</option>` : '') +
    names.map((n, i) => `<option value="${i}"${i === selected ? ' selected' : ''}>${escapeHtml(n)}</option>`).join('');
  document.getElementById('bank-col-date').innerHTML = options(cols.date, false);
  document.getElementById('bank-col-text').innerHTML = options(cols.text, true);
  document.getElementById('bank-col-amount').innerHTML = options(cols.amount, true);
  document.getElementById('bank-col-debit').innerHTML = options(cols.debit, true);
  document.getElementById('bank-col-credit').innerHTML = options(cols.credit, true);
  populateAccountSelect('bank-import-account');

  refreshBankImport();
  openModal('bank-import-modal');
}

function confirmBankImport() {
  const accountId = document.getElementById('bank-import-account').value;
  const chosen = bankImport.items.filter(i => i.selected && i.category);
  if (chosen.length === 0) return;
  mutate(`${chosen.length} Bankbuchungen importiert (${getAccountName(accountId)})`, () => {
    chosen.forEach(it => {
      data.entries.push({ id: uid(), type: it.type, amount: it.amount, category: it.category, account: accountId, date: it.date, label: '', note: it.text });
    });
  });
  closeModal('bank-import-modal');
  populateEntryFilters();
}

function handleImportFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    let imported;
    try {
      imported = JSON.parse(reader.result);
    } catch (err) {
      alert('Die Datei konnte nicht gelesen werden. Ist es eine gültige Budget-App-Exportdatei?');
      return;
    }
    if (!isValidImportedData(imported)) {
      alert('Diese Datei enthält keine gültigen Budget-App-Daten.');
      return;
    }
    if (!confirm('Der Import ersetzt alle aktuellen Daten in dieser App durch den Inhalt der Datei. Fortfahren?')) return;

    normalizeData(imported);

    mutate('Daten importiert', () => {
      data = imported;
    });
  };
  reader.readAsText(file);
}

function init() {
  document.getElementById('btn-prev-month').addEventListener('click', () => {
    state.month--;
    if (state.month < 0) { state.month = 11; state.year--; }
    carryForwardBudgets();
    generateRecurringEntriesForMonth(state.year, state.month);
    render();
  });

  document.getElementById('btn-next-month').addEventListener('click', () => {
    state.month++;
    if (state.month > 11) { state.month = 0; state.year++; }
    carryForwardBudgets();
    generateRecurringEntriesForMonth(state.year, state.month);
    render();
  });

  document.getElementById('btn-prev-year').addEventListener('click', () => {
    state.reportYear--;
    renderReportView();
  });

  document.getElementById('btn-next-year').addEventListener('click', () => {
    state.reportYear++;
    renderReportView();
  });

  document.getElementById('report-category-month-select').addEventListener('change', () => {
    renderReportCategoryTable();
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  document.querySelectorAll('[data-report-tab]').forEach(btn => {
    btn.addEventListener('click', () => setReportTab(btn.dataset.reportTab));
  });

  document.querySelectorAll('.bottom-tab[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      setView(btn.dataset.view);
      window.scrollTo(0, 0);
    });
  });
  document.getElementById('btn-tab-more').addEventListener('click', () => openModal('more-menu'));
  document.getElementById('btn-tab-add').addEventListener('click', () => openEntryModal(null));
  document.getElementById('btn-more').addEventListener('click', () => openModal('more-menu'));
  document.getElementById('btn-theme').addEventListener('click', cycleTheme);
  applyTheme(getThemePreference());
  document.querySelectorAll('[data-goto-view]').forEach(btn => {
    btn.addEventListener('click', () => { setView(btn.dataset.gotoView); window.scrollTo(0, 0); });
  });
  document.querySelectorAll('#more-menu .sheet-item').forEach(item => {
    item.addEventListener('click', () => {
      if (item.dataset.view) { setView(item.dataset.view); window.scrollTo(0, 0); }
      closeModal('more-menu');
    });
  });

  document.getElementById('btn-add-entry').addEventListener('click', () => openEntryModal(null));

  ['filter-date-from', 'filter-date-to', 'filter-category-group', 'filter-category', 'filter-account', 'filter-label'].forEach(id => {
    document.getElementById(id).addEventListener('change', readEntryFiltersFromInputs);
  });
  document.getElementById('filter-text').addEventListener('input', readEntryFiltersFromInputs);
  document.getElementById('btn-clear-filters').addEventListener('click', clearEntryFilters);
  document.getElementById('btn-toggle-filters').addEventListener('click', toggleEntryFilterPanel);

  document.getElementById('btn-settings').addEventListener('click', () => {
    renderSettings();
    openModal('settings-modal');
  });

  document.getElementById('btn-undo').addEventListener('click', undo);
  document.getElementById('btn-redo').addEventListener('click', redo);
  document.getElementById('btn-recent-moves').addEventListener('click', () => {
    renderRecentMoves();
    openModal('recent-moves-modal');
  });

  document.getElementById('btn-recurring').addEventListener('click', () => {
    renderRecurringList();
    openModal('recurring-modal');
  });
  document.getElementById('end-recurring-form').addEventListener('submit', handleEndRecurringSubmit);

  document.getElementById('btn-account-transfer').addEventListener('click', () => openAccountTransferModal(null));
  document.getElementById('account-transfer-form').addEventListener('submit', handleAccountTransferSubmit);
  document.getElementById('btn-delete-account-transfer').addEventListener('click', deleteCurrentAccountTransfer);
  document.getElementById('account-transfer-from').addEventListener('change', validateAccountTransferSelection);
  document.getElementById('account-transfer-to').addEventListener('change', validateAccountTransferSelection);

  document.getElementById('btn-clear-icon').addEventListener('click', () => {
    if (iconPickerTargetId) setCategoryIcon(iconPickerTargetId, '');
    closeModal('icon-picker-modal');
  });

  document.getElementById('btn-export').addEventListener('click', exportData);
  document.getElementById('btn-backup-now').addEventListener('click', exportData);
  document.getElementById('btn-backup-later').addEventListener('click', snoozeBackupReminder);
  document.getElementById('btn-export-csv').addEventListener('click', exportEntriesAsCsv);
  document.getElementById('btn-import').addEventListener('click', () => {
    document.getElementById('import-file-input').click();
  });
  document.getElementById('import-file-input').addEventListener('change', handleImportFile);
  document.getElementById('btn-bank-import').addEventListener('click', () => document.getElementById('bank-csv-input').click());
  document.getElementById('bank-csv-input').addEventListener('change', handleBankCsvFile);
  document.querySelectorAll('.bank-col, #bank-import-account').forEach(sel => sel.addEventListener('change', refreshBankImport));
  document.getElementById('bank-import-all').addEventListener('change', e => {
    bankImport.items.forEach(i => { i.selected = e.target.checked; });
    renderBankImportList();
  });
  document.getElementById('btn-bank-import-confirm').addEventListener('click', confirmBankImport);
  document.querySelector('[data-close-bank-import]').addEventListener('click', () => closeModal('bank-import-modal'));

  document.getElementById('btn-add-group').addEventListener('click', addNewGroup);
  document.getElementById('new-group-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addNewGroup(); }
  });

  document.getElementById('btn-add-account').addEventListener('click', addNewAccount);
  document.getElementById('new-account-balance').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addNewAccount(); }
  });

  document.getElementById('btn-add-depot').addEventListener('click', addNewDepot);
  document.getElementById('new-depot-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); addNewDepot(); }
  });
  document.getElementById('purchase-form').addEventListener('submit', handlePurchaseSubmit);
  document.getElementById('btn-delete-purchase').addEventListener('click', deleteCurrentPurchase);
  document.getElementById('purchase-quantity').addEventListener('input', updatePurchaseAmountFromPrice);
  document.getElementById('purchase-price').addEventListener('input', updatePurchaseAmountFromPrice);
  document.getElementById('current-value-form').addEventListener('submit', handleCurrentValueSubmit);
  document.getElementById('btn-price-lookup').addEventListener('click', lookupCryptoPrice);
  document.getElementById('price-lookup-symbol').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); lookupCryptoPrice(); }
  });
  ['current-value-price', 'current-value-currency', 'current-value-exchange-rate'].forEach(id => {
    document.getElementById(id).addEventListener('input', updateCurrentValuePreview);
  });

  document.getElementById('sale-form').addEventListener('submit', handleSaleSubmit);
  document.getElementById('btn-delete-sale').addEventListener('click', deleteCurrentSale);
  ['sale-quantity', 'sale-amount', 'sale-fee', 'sale-exchange-rate'].forEach(id => {
    document.getElementById(id).addEventListener('input', updateSalePreview);
  });

  document.getElementById('btn-add-forecast-expense').addEventListener('click', () => openForecastPositionModal('expense', null));
  document.getElementById('btn-add-forecast-income').addEventListener('click', () => openForecastPositionModal('income', null));
  document.getElementById('forecast-form').addEventListener('submit', handleForecastFormSubmit);
  document.getElementById('btn-delete-forecast').addEventListener('click', deleteCurrentForecastPosition);
  document.querySelectorAll('.forecast-type-btn').forEach(btn => {
    btn.addEventListener('click', () => switchForecastType(btn.dataset.forecastType));
  });
  document.querySelectorAll('[data-forecast-preset]').forEach(btn => {
    btn.addEventListener('click', () => applyForecastPreset(btn.dataset.forecastPreset));
  });


  ['report-category-list', 'report-category-matrix'].forEach(id => {
    const container = document.getElementById(id);
    const open = (e) => {
      const target = e.target.closest('[data-category-entries]');
      if (!target) return;
      e.preventDefault();
      openCategoryEntriesModal(target.dataset.categoryEntries, target.dataset.month);
    };
    container.addEventListener('click', open);
    container.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') open(e);
    });
  });

  document.getElementById('category-entries-list').addEventListener('click', (e) => {
    const row = e.target.closest('.entry-row');
    if (row) openEntryModal(row.dataset.id);
  });

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay').forEach(o => o.classList.add('hidden'));
    }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo();
    } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      redo();
    }
  });

  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => setEntryType(btn.dataset.type));
  });

  document.getElementById('entry-form').addEventListener('submit', handleEntryFormSubmit);
  document.getElementById('entry-amount').addEventListener('input', updateEntrySplitUi);
  ['entry-split', 'entry-split-payer'].forEach(id => document.getElementById(id).addEventListener('change', updateEntrySplitUi));
  document.getElementById('entry-split-percent').addEventListener('input', updateEntrySplitUi);

  document.getElementById('partner-summary').addEventListener('click', (e) => {
    if (e.target.closest('[data-open-settlement]')) openSettlementModal(null);
    else if (e.target.closest('[data-open-partner]')) openModal('partner-modal');
  });
  document.getElementById('btn-partner-settle').addEventListener('click', () => openSettlementModal(null));
  document.getElementById('partner-modal-list').addEventListener('click', (e) => {
    const row = e.target.closest('.entry-row');
    if (row) openEntryByType(row.dataset.id, row.dataset.type);
  });
  document.querySelectorAll('[data-settlement-direction]').forEach(btn => {
    btn.addEventListener('click', () => setSettlementDirection(btn.dataset.settlementDirection));
  });
  document.getElementById('settlement-form').addEventListener('submit', handleSettlementSubmit);

  document.getElementById('btn-budget-reset').addEventListener('click', openBudgetResetModal);
  document.getElementById('budget-reset-form').addEventListener('submit', handleBudgetResetSubmit);
  document.getElementById('btn-budget-rollover-restore').addEventListener('click', restoreBudgetRollover);

  document.getElementById('btn-reconcile-now').addEventListener('click', () => openReconcileModal());
  document.getElementById('btn-reconcile-later').addEventListener('click', snoozeReconcileReminder);
  document.getElementById('btn-reconcile-accounts').addEventListener('click', () => openReconcileModal());
  document.getElementById('reconcile-form').addEventListener('submit', handleReconcileSubmit);
  document.getElementById('reconcile-list').addEventListener('input', updateReconcileDiffs);
  document.getElementById('reconcile-list').addEventListener('click', (e) => {
    if (!e.target.closest('[data-reconcile-sign]')) return;
    const input = e.target.closest('.reconcile-row').querySelector('input');
    input.value = input.value.startsWith('-') ? input.value.slice(1) : `-${input.value}`;
    input.focus();
    updateReconcileDiffs();
  });
  document.getElementById('btn-delete-settlement').addEventListener('click', deleteCurrentSettlement);
  document.getElementById('entry-category').addEventListener('change', updateEntryBudgetHint);
  document.getElementById('entry-date').addEventListener('change', updateEntryBudgetHint);
  document.getElementById('btn-delete-entry').addEventListener('click', deleteCurrentEntry);
  document.getElementById('transfer-form').addEventListener('submit', handleTransferSubmit);
  document.getElementById('transfer-source').addEventListener('change', () => updateTransferAmountLimit());

  document.querySelector('[data-add-income-category]').addEventListener('click', () => {
    const input = document.getElementById('new-category-income');
    addIncomeCategory(input.value);
    input.value = '';
  });

  document.getElementById('new-category-income').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addIncomeCategory(e.target.value);
      e.target.value = '';
    }
  });

  updateUndoRedoButtons();
  carryForwardBudgets();
  generateRecurringEntriesForMonth(state.year, state.month);
  populateEntryFilters();
  render();
}

try {
  init();
} catch (e) {
  document.body.innerHTML = `<div class="fatal-error">
    <h2>Die App konnte nicht geladen werden</h2>
    <p>${escapeHtml(e.message)}</p>
    <p>Öffne die Entwicklerkonsole des Browsers (z. B. F12) für Details, oder starte die App über einen lokalen Server statt per Doppelklick.</p>
  </div>`;
}
