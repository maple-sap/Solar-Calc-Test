// ─── SolarCalc Client-Side Logic ───────────────────────────────────

const STORAGE_KEY = 'solar_calc_appliances';

// ─── DOM References ────────────────────────────────────────────────
const form = document.getElementById('appliance-form');
const tbody = document.getElementById('appliance-tbody');
const emptyState = document.getElementById('empty-state');
const tableWrapper = document.getElementById('table-wrapper');
const countBadge = document.getElementById('appliance-count');
const totalWattsEl = document.getElementById('total-watts');
const totalWhEl = document.getElementById('total-wh');
const btnCalculate = document.getElementById('btn-calculate');
const btnClearAll = document.getElementById('btn-clear-all');
const btnReset = document.getElementById('btn-reset');
const resultsSection = document.getElementById('results-section');

// ─── State ─────────────────────────────────────────────────────────
let appliances = [];

// ─── Init ──────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  form.addEventListener('submit', handleAdd);
  btnCalculate.addEventListener('click', calculateSolarSetup);
  btnClearAll.addEventListener('click', clearAllItems);
  btnReset.addEventListener('click', resetTable);
});

// ─── Data Management ───────────────────────────────────────────────

function loadData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    appliances = stored ? JSON.parse(stored) : [];
    renderTable();
  } catch (err) {
    console.error('Load error:', err);
    showToast('Could not load saved data.', 'error');
  }
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appliances));
  } catch (err) {
    console.error('Save error:', err);
    showToast('Could not save data to browser.', 'error');
  }
}

// ─── Add appliance handler ─────────────────────────────────────────
function handleAdd(e) {
  e.preventDefault();

  const name = document.getElementById('input-name').value.trim();
  const volts = parseFloat(document.getElementById('input-volts').value);
  const amps = parseFloat(document.getElementById('input-amps').value);
  const hoursPerDay = parseFloat(document.getElementById('input-hours').value);

  // Client-side validation
  if (!name || name.length > 100) {
    return showToast('Please enter a valid appliance name (max 100 chars).', 'error');
  }
  if (isNaN(volts) || volts < 1 || volts > 500) {
    return showToast('Voltage must be between 1 and 500.', 'error');
  }
  if (isNaN(amps) || amps < 0.01 || amps > 200) {
    return showToast('Amperage must be between 0.01 and 200.', 'error');
  }
  if (isNaN(hoursPerDay) || hoursPerDay < 0.1 || hoursPerDay > 24) {
    return showToast('Hours per day must be between 0.1 and 24.', 'error');
  }

  const newItem = {
    _id: Date.now().toString(), // Simple unique ID
    name,
    volts,
    amps,
    hoursPerDay,
    createdAt: new Date().toISOString()
  };

  appliances.unshift(newItem);
  saveData();
  renderTable();
  form.reset();
  showToast(`"${name}" added!`, 'success');

  // Hide results if shown (data changed)
  resultsSection.classList.add('hidden');
}

// ─── Delete appliance ──────────────────────────────────────────────
function deleteItem(id) {
  appliances = appliances.filter((a) => a._id !== id);
  saveData();
  renderTable();
  showToast('Appliance removed.', 'info');
  resultsSection.classList.add('hidden');
}

// ─── Clear all appliances ──────────────────────────────────────────
function clearAllItems() {
  if (!confirm('Are you sure you want to remove ALL appliances? This cannot be undone.')) return;

  appliances = [];
  saveData();
  renderTable();
  resultsSection.classList.add('hidden');
  showToast('All appliances cleared.', 'info');
}

// ─── Reset table and results ───────────────────────────────────────
function resetTable() {
  if (!confirm('Reset the table and calculation results?')) return;

  appliances = [];
  saveData();
  renderTable();
  resultsSection.classList.add('hidden');
  showToast('Table reset successfully.', 'success');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Render Table ──────────────────────────────────────────────────
function renderTable() {
  tbody.innerHTML = '';

  if (appliances.length === 0) {
    emptyState.classList.remove('hidden');
    tableWrapper.classList.add('hidden');
    btnCalculate.disabled = true;
    btnClearAll.classList.add('hidden');
    btnReset.classList.add('hidden');
    countBadge.textContent = '0 items';
    return;
  }

  emptyState.classList.add('hidden');
  tableWrapper.classList.remove('hidden');
  btnCalculate.disabled = false;
  btnClearAll.classList.remove('hidden');
  btnReset.classList.remove('hidden');
  countBadge.textContent = `${appliances.length} item${appliances.length !== 1 ? 's' : ''}`;

  let totalW = 0;
  let totalWh = 0;

  appliances.forEach((item, idx) => {
    const watts = item.volts * item.amps;
    const whPerDay = watts * item.hoursPerDay;
    totalW += watts;
    totalWh += whPerDay;

    const tr = document.createElement('tr');
    tr.className = 'row-animate';
    tr.style.animationDelay = `${idx * 0.05}s`;
    tr.innerHTML = `
      <td class="py-3 px-4 text-gray-500">${idx + 1}</td>
      <td class="py-3 px-4 font-medium text-gray-200">${escapeHtml(item.name)}</td>
      <td class="py-3 px-4 text-right text-gray-300">${item.volts}</td>
      <td class="py-3 px-4 text-right text-gray-300">${item.amps}</td>
      <td class="py-3 px-4 text-right font-medium text-solar-300">${watts.toFixed(1)}</td>
      <td class="py-3 px-4 text-right text-gray-300">${item.hoursPerDay}</td>
      <td class="py-3 px-4 text-right font-medium text-amber-300">${whPerDay.toFixed(1)}</td>
      <td class="py-3 px-4 text-center">
        <button class="btn-delete btn-delete-item" data-id="${item._id}" title="Remove appliance">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // Attach event listeners to delete buttons
  document.querySelectorAll('.btn-delete-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-id');
      if (confirm('Remove this appliance?')) {
        deleteItem(id);
      }
    });
  });

  totalWattsEl.textContent = `${totalW.toFixed(1)} W`;
  totalWhEl.textContent = `${totalWh.toFixed(1)} Wh`;
}

// ─── Solar Setup Calculation ───────────────────────────────────────
function calculateSolarSetup() {
  if (appliances.length === 0) return;

  // Constants for calculation
  const SYSTEM_VOLTAGE = 24;          // 24V battery system
  const BATTERY_DOD = 0.5;            // 50% depth of discharge (lead-acid safe)
  const INVERTER_SAFETY = 1.25;       // 25% safety margin for inverter
  const PEAK_SUN_HOURS = 5;           // Average peak sun hours per day
  const PANEL_LOSS_FACTOR = 1.3;      // 30% loss factor (wiring, heat, dust, etc.)
  const DAYS_OF_AUTONOMY = 1.5;       // 1.5 days of backup

  // Calculate totals
  let totalWatts = 0;
  let totalWhPerDay = 0;

  appliances.forEach((item) => {
    const watts = item.volts * item.amps;
    totalWatts += watts;
    totalWhPerDay += watts * item.hoursPerDay;
  });

  // Inverter sizing: total simultaneous load × safety factor, rounded up
  const inverterRaw = totalWatts * INVERTER_SAFETY;
  const inverterSizes = [500, 1000, 1500, 2000, 3000, 5000, 8000, 10000, 15000];
  const inverterSize = inverterSizes.find((s) => s >= inverterRaw) || Math.ceil(inverterRaw / 1000) * 1000;

  // Battery sizing: Wh needed ÷ system voltage ÷ DoD × autonomy days
  const batteryAh = (totalWhPerDay * DAYS_OF_AUTONOMY) / (SYSTEM_VOLTAGE * BATTERY_DOD);
  const batteryAhRounded = Math.ceil(batteryAh / 50) * 50; // Round up to nearest 50Ah
  const batteryKwh = (batteryAhRounded * SYSTEM_VOLTAGE) / 1000;

  // Solar panel sizing: daily Wh × loss factor ÷ peak sun hours
  const solarWattsNeeded = (totalWhPerDay * PANEL_LOSS_FACTOR) / PEAK_SUN_HOURS;
  const panelWattage = 400; // Standard modern panel
  const numPanels = Math.ceil(solarWattsNeeded / panelWattage);
  const totalSolarWatts = numPanels * panelWattage;

  // Update result cards
  document.getElementById('inverter-size').textContent = formatPower(inverterSize);
  document.getElementById('inverter-desc').textContent =
    `Pure sine wave, ${SYSTEM_VOLTAGE}V DC input. Handles ${totalWatts.toFixed(0)}W load with ${((INVERTER_SAFETY - 1) * 100).toFixed(0)}% safety margin.`;

  document.getElementById('battery-size').textContent = `${batteryAhRounded} Ah`;
  document.getElementById('battery-desc').textContent =
    `${SYSTEM_VOLTAGE}V system (${batteryKwh.toFixed(1)} kWh). ${DAYS_OF_AUTONOMY} days autonomy at ${(BATTERY_DOD * 100).toFixed(0)}% DoD.`;

  document.getElementById('solar-size').textContent = formatPower(totalSolarWatts);
  document.getElementById('solar-desc').textContent =
    `${numPanels}× ${panelWattage}W panels. Based on ${PEAK_SUN_HOURS} peak sun hours/day with ${((PANEL_LOSS_FACTOR - 1) * 100).toFixed(0)}% system losses.`;

  // Breakdown
  const breakdown = document.getElementById('breakdown-content');
  breakdown.innerHTML = `
    <div class="breakdown-item">
      <div class="label">Total Appliances</div>
      <div class="value">${appliances.length}</div>
    </div>
    <div class="breakdown-item">
      <div class="label">Peak Load (All On)</div>
      <div class="value">${totalWatts.toFixed(1)} W</div>
    </div>
    <div class="breakdown-item">
      <div class="label">Daily Consumption</div>
      <div class="value">${totalWhPerDay.toFixed(1)} Wh (${(totalWhPerDay / 1000).toFixed(2)} kWh)</div>
    </div>
    <div class="breakdown-item">
      <div class="label">Inverter Rating</div>
      <div class="value">${formatPower(inverterSize)} (${SYSTEM_VOLTAGE}V DC)</div>
    </div>
    <div class="breakdown-item">
      <div class="label">Battery Bank</div>
      <div class="value">${batteryAhRounded} Ah @ ${SYSTEM_VOLTAGE}V (${batteryKwh.toFixed(1)} kWh)</div>
    </div>
    <div class="breakdown-item">
      <div class="label">Solar Array</div>
      <div class="value">${numPanels}× ${panelWattage}W = ${totalSolarWatts}W total</div>
    </div>
    <div class="breakdown-item">
      <div class="label">System Voltage</div>
      <div class="value">${SYSTEM_VOLTAGE}V DC</div>
    </div>
    <div class="breakdown-item">
      <div class="label">Days of Autonomy</div>
      <div class="value">${DAYS_OF_AUTONOMY} days</div>
    </div>
  `;

  // Show results section with animation
  resultsSection.classList.remove('hidden');
  resultsSection.classList.add('reveal-animate');
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

  showToast('Solar setup calculated! Scroll down to see results.', 'success');
}

// ─── Utilities ─────────────────────────────────────────────────────

function formatPower(watts) {
  if (watts >= 1000) {
    return `${(watts / 1000).toFixed(1)} kW`;
  }
  return `${watts} W`;
}

// Prevent XSS in rendered content
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Toast notification system
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}
