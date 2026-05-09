/* ── FinPlan Pro ZA — main.js ── */

// ── STATE ──────────────────────────────────────────────────────────────────
const STATE = {
  currency: 'ZAR',
  currencySymbol: 'R',
  exchangeRates: {},
  dataSaver: false,
  goals: {
    emergency: { target: 50000, saved: 12000, deadline: '2025-12-31', stage: 1 },
    home:      { target: 800000, saved: 45000, deadline: '2028-03-01' },
    invest:    { target: 300000, saved: 18000, deadline: '2030-06-01', tfsaUsed: 72000 },
    car:       { target: 120000, saved: 8500,  deadline: '2026-09-01' },
    custom:    { target: 25000,  saved: 3200,  deadline: '2027-01-01', name: 'Holiday Fund' },
  },
  group: {
    member1: { name: 'Thabo', income: 28000, pct: 15 },
    member2: { name: 'Nomsa', income: 22000, pct: 12 },
    stokvel: false, stokvelAmount: 1500,
  },
  timescale: { years: 10, start: 10000, monthly: 2000, rate: 8.5, compound: true },
  tracker: {},
  taxRate: 26,
  primeRate: 11.75,
};

const CURRENCIES = {
  ZAR: { symbol: 'R',  name: 'South African Rand' },
  USD: { symbol: '$',  name: 'US Dollar' },
  EUR: { symbol: '€',  name: 'Euro' },
  GBP: { symbol: '£',  name: 'British Pound' },
  BWP: { symbol: 'P',  name: 'Botswana Pula' },
  ZMW: { symbol: 'K',  name: 'Zambian Kwacha' },
  NAD: { symbol: 'N$', name: 'Namibian Dollar' },
  KES: { symbol: 'Ksh',name: 'Kenyan Shilling' },
};

// NSFAS 2025 Data
const NSFAS_DATA = {
  monthly_living: 1650,
  books_annual: 5678,
  transport_monthly: 750,
  accommodation_metro_catered: 65993,
  accommodation_metro_noncatered: 56633,
  disability_extra: 'Additional support available',
  annual_total_increase: '46%',
  previous_annual: 10000,
  current_annual: 14600,
};

// TFSA Limits
const TFSA = { annual: 36000, lifetime: 500000 };

// SA Tax Brackets 2024/25
const TAX_BRACKETS = [
  { min: 0,       max: 237100,  rate: 0.18, rebate: 0 },
  { min: 237101,  max: 370500,  rate: 0.26, rebate: 42678 },
  { min: 370501,  max: 512800,  rate: 0.31, rebate: 77362 },
  { min: 512801,  max: 673000,  rate: 0.36, rebate: 121475 },
  { min: 673001,  max: 857900,  rate: 0.39, rebate: 179147 },
  { min: 857901,  max: 1817000, rate: 0.41, rebate: 251258 },
  { min: 1817001, max: Infinity,rate: 0.45, rebate: 644489 },
];

// ── STORAGE ──────────────────────────────────────────────────────────────────
function saveAll() {
  try { localStorage.setItem('finplan_state', JSON.stringify(STATE)); } catch(e) {}
}

function loadAll() {
  try {
    const raw = localStorage.getItem('finplan_state');
    if (raw) {
      const saved = JSON.parse(raw);
      Object.assign(STATE.goals,  saved.goals  || {});
      Object.assign(STATE.group,  saved.group  || {});
      Object.assign(STATE.timescale, saved.timescale || {});
      STATE.tracker   = saved.tracker   || {};
      STATE.currency  = saved.currency  || 'ZAR';
      STATE.dataSaver = saved.dataSaver || false;
      STATE.taxRate   = saved.taxRate   || 26;
    }
  } catch(e) {}
}

// ── FORMATTING ────────────────────────────────────────────────────────────────
function fmt(n, decimals = 0) {
  const sym = CURRENCIES[STATE.currency]?.symbol || 'R';
  const val = convertFromZAR(n);
  return sym + Number(val).toLocaleString('en-ZA', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function convertFromZAR(n) {
  if (STATE.currency === 'ZAR') return n;
  const rate = STATE.exchangeRates[STATE.currency];
  return rate ? (n / rate) : n;
}

function pct(a, b) {
  if (!b) return 0;
  return Math.min(100, Math.round((a / b) * 100));
}

// ── INIT ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  loadAll();
  setupTabs();
  setupCurrencySelector();
  setupDataSaver();
  renderDashboard();
  renderGoals();
  renderGroupSplit();
  renderTimescale();
  renderInterestEngine();
  renderTracker();
  renderStrategies();
  renderNSFAS();
  await fetchExchangeRates();
  fetchFinancialNews();
  startTickerAnimation();
  populateCurrencyStrip();
});

// ── TABS ─────────────────────────────────────────────────────────────────────
function setupTabs() {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const id = tab.dataset.tab;
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + id)?.classList.add('active');
    });
  });
}

// ── CURRENCY ─────────────────────────────────────────────────────────────────
function setupCurrencySelector() {
  const sel = document.getElementById('currencySelect');
  if (!sel) return;

  Object.entries(CURRENCIES).forEach(([code, info]) => {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = `${info.symbol} ${code}`;
    if (code === STATE.currency) opt.selected = true;
    sel.appendChild(opt);
  });

  sel.addEventListener('change', () => {
    STATE.currency = sel.value;
    saveAll();
    refreshAllDisplays();
  });
}

async function fetchExchangeRates() {
  try {
    // Frankfurter API — free, no key needed
    const res = await fetch('https://api.frankfurter.dev/v2/rates?base=ZAR&quotes=USD,EUR,GBP,BWP,ZMW,NAD,KES');
    if (!res.ok) throw new Error();
    const data = await res.json();
    // rates are ZAR → X, so 1 ZAR = data.rates.USD
    // we need X → ZAR: rate = 1/data.rates.X
    STATE.exchangeRates = {};
    for (const [code, rate] of Object.entries(data.rates || {})) {
      STATE.exchangeRates[code] = 1 / rate; // ZAR per 1 unit of foreign currency
    }
    STATE.exchangeRates.ZAR = 1;
    updateLiveBadge(data.rates);
    populateCurrencyStrip(data.rates);
  } catch(e) {
    // fallback static rates (approximate May 2025)
    STATE.exchangeRates = { ZAR:1, USD:18.6, EUR:20.1, GBP:23.5, BWP:1.4, ZMW:0.9, NAD:1.0, KES:0.14 };
    updateLiveBadge(null);
  }
}

function updateLiveBadge(rates) {
  const el = document.getElementById('liveRateText');
  if (!el) return;
  if (rates && rates.USD) {
    el.textContent = `1 USD = R${(1/rates.USD).toFixed(2)}`;
  } else {
    el.textContent = 'Cached rates';
  }
}

function populateCurrencyStrip(rates) {
  const strip = document.getElementById('currencyStrip');
  if (!strip) return;
  strip.innerHTML = '';
  const pairs = [
    ['USD', 'USD/ZAR'], ['EUR', 'EUR/ZAR'], ['GBP', 'GBP/ZAR'],
    ['BWP', 'BWP/ZAR'], ['NAD', 'NAD/ZAR'], ['ZMW', 'ZMW/ZAR'], ['KES', 'KES/ZAR'],
  ];

  pairs.forEach(([code, label]) => {
    const zarPerUnit = STATE.exchangeRates[code] || '—';
    const chip = document.createElement('div');
    chip.className = 'currency-chip';
    chip.innerHTML = `
      <span class="pair">${label}</span>
      <span class="rate">${typeof zarPerUnit === 'number' ? 'R' + zarPerUnit.toFixed(2) : zarPerUnit}</span>
      <span class="change text-muted">Live</span>
    `;
    strip.appendChild(chip);
  });
}

function refreshAllDisplays() {
  renderDashboard();
  renderGoals();
  renderGroupSplit();
  renderTimescale();
  renderTracker();
  renderStrategies();
}

// ── DATA SAVER ────────────────────────────────────────────────────────────────
function setupDataSaver() {
  const btn = document.getElementById('dataSaverBtn');
  if (!btn) return;
  if (STATE.dataSaver) { document.body.classList.add('data-saver'); btn.classList.add('active'); btn.textContent = '⚡ Normal'; }
  btn.addEventListener('click', () => {
    STATE.dataSaver = !STATE.dataSaver;
    document.body.classList.toggle('data-saver', STATE.dataSaver);
    btn.classList.toggle('active', STATE.dataSaver);
    btn.textContent = STATE.dataSaver ? '⚡ Normal' : '🔋 Data Saver';
    saveAll();
  });
}

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
function renderDashboard() {
  const totalSaved = Object.values(STATE.goals).reduce((s, g) => s + g.saved, 0);
  const totalTarget = Object.values(STATE.goals).reduce((s, g) => s + g.target, 0);
  const householdIncome = STATE.group.member1.income + STATE.group.member2.income;
  const monthlyContrib = Math.round(householdIncome * (STATE.group.member1.pct + STATE.group.member2.pct) / 200);

  setEl('dash-total-saved',    fmt(totalSaved));
  setEl('dash-total-target',   fmt(totalTarget));
  setEl('dash-household',      fmt(householdIncome));
  setEl('dash-monthly-contrib',fmt(monthlyContrib));

  const overallPct = pct(totalSaved, totalTarget);
  setEl('dash-overall-pct', overallPct + '%');
  animateBar('dash-overall-bar', overallPct);

  // Mini rings
  const goalKeys = ['emergency','home','invest','car','custom'];
  const colors   = ['#00e5ff','#0d6efd','#00c896','#ffd60a','#ff6b6b'];
  const labels   = ['Emergency','Deposit','Invest','Car','Custom'];

  goalKeys.forEach((key, i) => {
    const g = STATE.goals[key];
    const p = pct(g.saved, g.target);
    renderRing(`ring-${key}`, p, colors[i], labels[i]);
  });

  renderSparkline();
}

function setEl(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

function animateBar(id, pct) {
  const el = document.getElementById(id);
  if (el) { el.style.width = '0%'; setTimeout(() => el.style.width = pct + '%', 50); }
}

function renderRing(id, percent, color, label) {
  const container = document.getElementById(id);
  if (!container) return;
  const r = 36, cx = 44, cy = 44, stroke = 6;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - percent / 100);
  container.innerHTML = `
    <div class="ring-container">
      <svg class="ring-svg" width="88" height="88" viewBox="0 0 88 88">
        <circle class="ring-track" cx="${cx}" cy="${cy}" r="${r}" stroke-width="${stroke}"/>
        <circle class="ring-fill" cx="${cx}" cy="${cy}" r="${r}" stroke-width="${stroke}"
          stroke="${color}"
          stroke-dasharray="${circ}"
          stroke-dashoffset="${circ}"
          style="transition:stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)"
          data-offset="${offset}"/>
      </svg>
      <div class="ring-label">
        <div class="ring-pct">${percent}%</div>
        <div class="ring-name">${label}</div>
      </div>
    </div>`;
  setTimeout(() => {
    const circle = container.querySelector('.ring-fill');
    if (circle) circle.style.strokeDashoffset = offset;
  }, 100);
}

function renderSparkline() {
  const svg = document.getElementById('sparkline');
  if (!svg) return;
  const months = getCurrentYearMonths();
  const vals = months.map(m => {
    const d = STATE.tracker[m] || {};
    return (d.savings || 0);
  });
  const max = Math.max(...vals, 1);
  const w = 600, h = 80, pad = 10;
  const pts = vals.map((v, i) => {
    const x = pad + (i / (vals.length - 1)) * (w - pad * 2);
    const y = h - pad - (v / max) * (h - pad * 2);
    return `${x},${y}`;
  });
  const path = `M${pts.join('L')}`;
  const fillPath = `M${pts[0]} L${pts.join('L')} L${600-10},${h} L${10},${h} Z`;
  svg.innerHTML = `
    <defs>
      <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(0,229,255,0.3)"/>
        <stop offset="100%" stop-color="rgba(0,229,255,0)"/>
      </linearGradient>
    </defs>
    <path d="${fillPath}" fill="url(#sparkGrad)"/>
    <path d="${path}" fill="none" stroke="#00e5ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  `;
}

// ── GOALS ─────────────────────────────────────────────────────────────────────
function renderGoals() {
  const container = document.getElementById('goals-container');
  if (!container) return;

  const goalDefs = [
    { key: 'emergency', icon: '🛡️', name: 'Emergency Fund', tag: 'Stage-Based Safety Net', color: '#00e5ff', extra: 'emergency' },
    { key: 'home',      icon: '🏠', name: 'Home Deposit',    tag: 'Bond — Prime Rate Linked',color: '#0d6efd', extra: 'home' },
    { key: 'invest',    icon: '📈', name: 'Investment / TFSA',tag: 'Tax-Free + RA Growth',   color: '#00c896', extra: 'invest' },
    { key: 'car',       icon: '🚗', name: 'Dream Car',        tag: 'Personal Goal',           color: '#ffd60a', extra: null },
    { key: 'custom',    icon: '✨', name: STATE.goals.custom.name || 'Custom Goal', tag: 'Your Goal', color: '#ff6b6b', extra: 'custom' },
  ];

  container.innerHTML = goalDefs.map(def => {
    const g = STATE.goals[def.key];
    const p = pct(g.saved, g.target);
    return `
      <div class="glass-card goal-card" id="goal-card-${def.key}">
        <div class="goal-card-header">
          <div class="goal-icon" style="background:${def.color}22;border:1px solid ${def.color}44">${def.icon}</div>
          <div class="goal-meta">
            <div class="goal-name">${def.key === 'custom' ? `<input type="text" class="glass-input" id="custom-name" value="${g.name || 'Custom Goal'}" placeholder="Goal name" style="font-size:0.88rem;padding:4px 8px" oninput="updateCustomName(this.value)">` : def.name}</div>
            <div class="goal-tag">${def.tag}</div>
          </div>
        </div>

        <div class="goal-inputs">
          <div class="input-row">
            <span class="input-label">Target</span>
            <input type="number" class="glass-input" value="${g.target}" placeholder="Target"
              onchange="updateGoal('${def.key}','target',this.value)">
          </div>
          <div class="input-row">
            <span class="input-label">Saved</span>
            <input type="number" class="glass-input" value="${g.saved}" placeholder="Saved"
              onchange="updateGoal('${def.key}','saved',this.value)">
          </div>
          <div class="input-row">
            <span class="input-label">Deadline</span>
            <input type="date" class="glass-input" value="${g.deadline || ''}"
              onchange="updateGoal('${def.key}','deadline',this.value)">
          </div>
        </div>

        ${def.extra === 'emergency' ? renderEmergencyExtras(g) : ''}
        ${def.extra === 'invest'    ? renderInvestExtras(g) : ''}
        ${def.extra === 'home'      ? renderHomeExtras(g) : ''}

        <div class="goal-progress-bar">
          <div class="goal-progress-fill" style="width:${p}%;background:linear-gradient(90deg,${def.color},${def.color}99)"></div>
        </div>
        <div class="goal-stats">
          <span class="saved">${fmt(g.saved)} saved</span>
          <span>${p}% of ${fmt(g.target)}</span>
        </div>
        ${g.deadline ? `<div class="text-muted mt-1" style="font-size:0.72rem">📅 ${daysUntil(g.deadline)} days remaining</div>` : ''}
      </div>`;
  }).join('');
}

function renderEmergencyExtras(g) {
  const stage1Done = g.saved >= 10000;
  const stage2Target = (STATE.tracker[getCurrentMonth()]?.expenses || 25000) * 5;
  const stage2Done  = g.saved >= stage2Target;
  return `
    <div class="stage-cards">
      <div class="stage-card ${stage1Done ? 'completed' : ''}">
        <div class="stage-number">Stage 1 ${stage1Done ? '✅' : ''}</div>
        <div class="stage-amount">${fmt(10000)}</div>
        <div class="stage-label">Starter buffer</div>
      </div>
      <div class="stage-card ${stage2Done ? 'completed' : ''}">
        <div class="stage-number">Stage 2 ${stage2Done ? '✅' : ''}</div>
        <div class="stage-amount">${fmt(stage2Target)}</div>
        <div class="stage-label">3–6 months expenses</div>
      </div>
    </div>`;
}

function renderInvestExtras(g) {
  const used = g.tfsaUsed || 0;
  const remaining = TFSA.lifetime - used;
  const annualUsed = used % TFSA.annual;
  const annualLeft = TFSA.annual - annualUsed;
  const warn = annualUsed >= TFSA.annual;
  return `
    <div class="glass-card-sm mt-2" style="padding:10px 12px">
      <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:6px">TFSA TRACKER 2025</div>
      <div class="flex-between" style="font-size:0.8rem">
        <span>Annual used: <span class="text-mono text-teal">${fmt(annualUsed)}</span></span>
        <span>Left: <span class="text-mono">${fmt(annualLeft)}</span></span>
      </div>
      <div class="savings-rate-bar mt-1">
        <div class="savings-rate-fill ${warn ? 'poor' : 'good'}" style="width:${pct(annualUsed,TFSA.annual)}%"></div>
      </div>
      <div style="font-size:0.72rem;color:var(--text-muted)">Lifetime: ${fmt(used)} / ${fmt(TFSA.lifetime)}</div>
      <div class="tfsa-warning ${warn ? 'show' : ''}">⚠ Annual TFSA limit reached (${fmt(TFSA.annual)}). Additional contributions are not tax-free.</div>
    </div>`;
}

function renderHomeExtras(g) {
  const prime = STATE.primeRate;
  return `
    <div class="glass-card-sm mt-2" style="padding:10px 12px">
      <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:6px">PRIME RATE LINK — Current Prime: ${prime}%</div>
      <div class="prime-presets">
        ${[-2,-1,0,1,2].map(x => `<button class="prime-btn ${(prime+x)===prime?'active':''}" onclick="setPrimeDelta(${x})">Prime${x>=0?'+':''}${x}%<br><small>${(prime+x).toFixed(2)}%</small></button>`).join('')}
      </div>
    </div>`;
}

function setPrimeDelta(delta) {
  STATE.primeRate = 11.75 + delta;
  renderGoals();
  renderInterestEngine();
  saveAll();
}

function updateGoal(key, field, val) {
  STATE.goals[key][field] = field === 'deadline' ? val : parseFloat(val) || 0;
  saveAll();
  renderDashboard();
  renderStrategies();
  if (key === 'invest') renderGoals();
  toast(`${key} goal updated`);
}

function updateCustomName(val) {
  STATE.goals.custom.name = val;
  saveAll();
}

function daysUntil(dateStr) {
  const d = new Date(dateStr) - new Date();
  return Math.max(0, Math.ceil(d / 86400000));
}

// ── GROUP SPLIT ────────────────────────────────────────────────────────────────
function renderGroupSplit() {
  const g = STATE.group;
  const household = g.member1.income + g.member2.income;
  const c1 = g.member1.income * g.member1.pct / 100;
  const c2 = g.member2.income * g.member2.pct / 100;
  const total = c1 + c2 + (g.stokvel ? g.stokvelAmount : 0);
  const p1 = household ? (g.member1.income / household * 100).toFixed(1) : 50;
  const p2 = (100 - p1).toFixed(1);

  setEl('split-total',    fmt(total));
  setEl('split-household',fmt(household));
  setEl('split-c1',       fmt(c1));
  setEl('split-c2',       fmt(c2));
  setEl('split-bar-1',   '');

  const bar = document.getElementById('split-bar-1');
  if (bar) {
    bar.innerHTML = `
      <div class="split-seg" style="width:${p1}%" title="${g.member1.name}: ${p1}%"></div>
      <div class="split-seg" style="width:${p2}%" title="${g.member2.name}: ${p2}%"></div>`;
  }

  // RA Tax back estimate
  const m1Annual = g.member1.income * 12;
  const raContrib = c1 * 12;
  const bracket = TAX_BRACKETS.find(b => m1Annual >= b.min && m1Annual <= b.max) || TAX_BRACKETS[0];
  const taxBack = Math.min(raContrib * 0.275, raContrib * bracket.rate);
  setEl('ra-taxback', fmt(taxBack) + '/yr estimated SARS rebate');
}

// ── TIMESCALE ──────────────────────────────────────────────────────────────────
function renderTimescale() {
  const ts = STATE.timescale;
  const projected = calcProjected(ts.start, ts.monthly, ts.rate / 100, ts.years, ts.compound);

  const slider = document.getElementById('timescale-slider');
  if (slider) {
    slider.value = ts.years;
    slider.oninput = e => {
      STATE.timescale.years = +e.target.value;
      setEl('timescale-years-label', STATE.timescale.years + ' years');
      setEl('timescale-projected', fmt(calcProjected(ts.start, ts.monthly, ts.rate/100, STATE.timescale.years, ts.compound)));
      saveAll();
    };
  }

  setEl('timescale-years-label', ts.years + ' years');
  setEl('timescale-projected',   fmt(projected));
  setEl('timescale-start',       fmt(ts.start));
  setEl('timescale-monthly',     fmt(ts.monthly));
}

function calcProjected(P, M, r, years, compound) {
  const n = years * 12;
  const monthlyRate = r / 12;
  if (compound && monthlyRate > 0) {
    return P * Math.pow(1 + monthlyRate, n) + M * ((Math.pow(1 + monthlyRate, n) - 1) / monthlyRate);
  }
  return P + M * n + P * r * years;
}

// ── INTEREST ENGINE ────────────────────────────────────────────────────────────
function renderInterestEngine() {
  updateGrowthChart();
}

function updateGrowthChart() {
  const ts = STATE.timescale;
  const canvas = document.getElementById('growthChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width = canvas.offsetWidth || 600;
  const H = canvas.height = 220;
  const maxYrs = 30;
  const cpi = 4.5 / 100;

  const nominalPts = [], realPts = [], simplePts = [];
  for (let y = 0; y <= maxYrs; y++) {
    nominalPts.push(calcProjected(ts.start, ts.monthly, ts.rate/100, y, true));
    realPts.push(calcProjected(ts.start, ts.monthly, (ts.rate - cpi*100)/100, y, true));
    simplePts.push(calcProjected(ts.start, ts.monthly, ts.rate/100, y, false));
  }

  const maxVal = Math.max(...nominalPts);
  const pad = { top: 20, right: 20, bottom: 40, left: 60 };
  const dW = W - pad.left - pad.right;
  const dH = H - pad.top - pad.bottom;

  ctx.clearRect(0, 0, W, H);

  function toX(i) { return pad.left + (i / maxYrs) * dW; }
  function toY(v) { return pad.top + dH - (v / maxVal) * dH; }

  function drawLine(pts, color, dash = []) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dash);
    pts.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function fillArea(pts, color) {
    ctx.beginPath();
    ctx.fillStyle = color;
    pts.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
    ctx.lineTo(toX(maxYrs), toY(0));
    ctx.lineTo(toX(0), toY(0));
    ctx.closePath();
    ctx.fill();
  }

  fillArea(nominalPts, 'rgba(0,229,255,0.07)');
  fillArea(realPts,    'rgba(0,200,150,0.05)');
  drawLine(simplePts,  'rgba(255,214,10,0.5)', [6,4]);
  drawLine(realPts,    '#00c896');
  drawLine(nominalPts, '#00e5ff');

  // Current years marker
  const curX = toX(ts.years);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4,4]);
  ctx.beginPath(); ctx.moveTo(curX, pad.top); ctx.lineTo(curX, pad.top + dH); ctx.stroke();
  ctx.setLineDash([]);

  // Axes
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  [0,25,50,75,100].forEach(pctY => {
    const y = pad.top + dH * (1 - pctY/100);
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + dW, y); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.font = '10px Space Mono, monospace';
    ctx.fillText(fmtShort(maxVal * pctY/100), 2, y + 4);
  });

  [0,5,10,15,20,25,30].forEach(yr => {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.font = '10px Space Mono, monospace';
    ctx.fillText(yr + 'y', toX(yr) - 5, pad.top + dH + 20);
  });

  // Legend
  const legend = [
    { label: 'Compound', color: '#00e5ff' },
    { label: 'Real (CPI adj.)', color: '#00c896' },
    { label: 'Simple', color: '#ffd60a' },
  ];
  legend.forEach((l, i) => {
    ctx.fillStyle = l.color;
    ctx.fillRect(pad.left + i * 140, 5, 12, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '11px Outfit, sans-serif';
    ctx.fillText(l.label, pad.left + i * 140 + 16, 12);
  });
}

function fmtShort(n) {
  if (n >= 1e6) return 'R' + (n/1e6).toFixed(1) + 'M';
  if (n >= 1e3) return 'R' + (n/1e3).toFixed(0) + 'k';
  return 'R' + n.toFixed(0);
}

// ── TRACKER ────────────────────────────────────────────────────────────────────
function getCurrentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}

function getCurrentYearMonths() {
  const months = [];
  const yr = new Date().getFullYear();
  for (let m = 1; m <= 12; m++) months.push(`${yr}-${String(m).padStart(2,'0')}`);
  return months;
}

function renderTracker() {
  const container = document.getElementById('tracker-months');
  if (!container) return;

  // SA Tax Year toggle
  const useSATax = document.getElementById('sa-tax-year')?.checked;
  const months = useSATax ? getSATaxMonths() : getCurrentYearMonths();

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  container.innerHTML = months.map(key => {
    const [yr, mo] = key.split('-');
    const d = STATE.tracker[key] || { income: 0, expenses: 0, savings: 0, family: 0 };
    const savingsRate = d.income ? (d.savings / d.income * 100) : 0;
    const rateClass = savingsRate >= 20 ? 'good' : savingsRate >= 10 ? 'ok' : 'poor';
    return `
      <div class="month-cell ${key === getCurrentMonth() ? 'active' : ''}" onclick="openMonthEdit('${key}')">
        <div class="month-name">${monthNames[+mo-1]} ${yr}</div>
        <div class="month-saved" style="color:var(--teal)">${fmt(d.savings)}</div>
        <div class="savings-rate-bar">
          <div class="savings-rate-fill ${rateClass}" style="width:${Math.min(savingsRate,100)}%"></div>
        </div>
        <div style="font-size:0.68rem;color:var(--text-muted)">${savingsRate.toFixed(0)}% saved</div>
      </div>`;
  }).join('');

  renderTrackerSummary(months);
}

function getSATaxMonths() {
  const now = new Date();
  const yr = now.getMonth() < 2 ? now.getFullYear() - 1 : now.getFullYear();
  const months = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(yr, 2 + i);
    months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }
  return months;
}

function renderTrackerSummary(months) {
  let totIncome = 0, totExp = 0, totSav = 0, totFamily = 0;
  months.forEach(m => {
    const d = STATE.tracker[m] || {};
    totIncome  += d.income   || 0;
    totExp     += d.expenses || 0;
    totSav     += d.savings  || 0;
    totFamily  += d.family   || 0;
  });
  setEl('tracker-tot-income',  fmt(totIncome));
  setEl('tracker-tot-expenses',fmt(totExp));
  setEl('tracker-tot-savings', fmt(totSav));
  setEl('tracker-tot-family',  fmt(totFamily));
}

function openMonthEdit(key) {
  const d = STATE.tracker[key] || {};
  const [yr, mo] = key.split('-');
  const names = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const modal = document.getElementById('month-modal');
  if (!modal) return;
  modal.innerHTML = `
    <div class="glass-card" style="max-width:400px;width:100%;position:relative">
      <div class="flex-between mb-2">
        <div class="section-title" style="font-size:1rem">📅 ${names[+mo]} ${yr}</div>
        <button class="btn btn-glass btn-sm" onclick="closeModal()">✕</button>
      </div>
      ${['income','expenses','savings','family'].map(field => `
        <div class="input-row mb-1">
          <span class="input-label">${field === 'family' ? 'Family Support' : field.charAt(0).toUpperCase() + field.slice(1)}</span>
          <input type="number" class="glass-input" id="modal-${field}" value="${d[field] || 0}" placeholder="0">
        </div>`).join('')}
      <button class="btn btn-primary mt-2" style="width:100%" onclick="saveMonth('${key}')">Save Month</button>
    </div>`;
  modal.style.display = 'flex';
}

function saveMonth(key) {
  STATE.tracker[key] = {
    income:   parseFloat(document.getElementById('modal-income')?.value)   || 0,
    expenses: parseFloat(document.getElementById('modal-expenses')?.value) || 0,
    savings:  parseFloat(document.getElementById('modal-savings')?.value)  || 0,
    family:   parseFloat(document.getElementById('modal-family')?.value)   || 0,
  };
  saveAll();
  closeModal();
  renderTracker();
  renderDashboard();
  toast('Month saved ✓');
}

function closeModal() {
  const m = document.getElementById('month-modal');
  if (m) m.style.display = 'none';
}

// ── STRATEGIES ─────────────────────────────────────────────────────────────────
function renderStrategies() {
  const g = STATE.goals;
  const gr = STATE.group;
  const income = gr.member1.income + gr.member2.income;
  const needs  = Math.round(income * 0.50);
  const wants  = Math.round(income * 0.30);
  const saves  = Math.round(income * 0.20);
  const container = document.getElementById('strategies-container');
  if (!container) return;

  const strats = [
    {
      icon: '⚖️', color: '#00e5ff',
      name: '50/30/20 (ZAR Edition)',
      desc: `Tailored for SA's high transport & data costs. Needs: ${fmt(needs)}/mo | Wants: ${fmt(wants)}/mo | Savings: ${fmt(saves)}/mo. Adjust for load shedding costs (~R500–R1,500/mo generator/inverter).`,
    },
    {
      icon: '🏦', color: '#00c896',
      name: 'TFSA — Max Your R36k Annual',
      desc: `Contribute ${fmt(3000)}/mo to hit the annual TFSA limit. Your remaining lifetime cap: ${fmt(Math.max(0, TFSA.lifetime - (g.invest.tfsaUsed||0)))}. Interest, dividends & capital gains are fully tax-free.`,
    },
    {
      icon: '📉', color: '#ffd60a',
      name: 'Debt Snowball (Store Cards First)',
      desc: `Target high-interest retail debt (Edgars, Woolworths, etc. often 20–28% p.a.). Pay minimums on all debt. Put every spare rand on the highest-rate account first. Saves thousands in interest.`,
    },
    {
      icon: '📅', color: '#ff6b6b',
      name: 'DCA — Rand-Cost Averaging',
      desc: `Invest ${fmt(Math.round(saves * 0.5))}/mo consistently regardless of market. Over ${STATE.timescale.years} years at ${STATE.timescale.rate}%, projected: ${fmt(calcProjected(0, Math.round(saves*0.5), STATE.timescale.rate/100, STATE.timescale.years, true))}.`,
    },
    {
      icon: '🏛️', color: '#9c88ff',
      name: 'Retirement Annuity (RA) Tax Break',
      desc: `Contribute up to 27.5% of taxable income (max R350,000/yr) to an RA. At your marginal rate (~${STATE.taxRate}%), a ${fmt(2000)}/mo RA contribution yields ~${fmt(2000 * STATE.taxRate / 100)}/mo back from SARS.`,
    },
    {
      icon: '🤝', color: '#ffd60a',
      name: 'Stokvel / Group Savings',
      desc: `South African community saving at its finest. Pool ${fmt(gr.stokvelAmount || 1500)}/mo with trusted members. Rotating payouts build lump sums fast — ideal for home deposits or big purchases without credit.`,
    },
  ];

  container.innerHTML = `<div class="grid-3 stagger-in">` + strats.map(s => `
    <div class="strategy-card" style="border-top:3px solid ${s.color}">
      <div class="strategy-icon">${s.icon}</div>
      <div class="strategy-name">${s.name}</div>
      <div class="strategy-desc">${s.desc}</div>
    </div>`).join('') + `</div>`;
}

// ── NSFAS PANEL ────────────────────────────────────────────────────────────────
function renderNSFAS() {
  const el = document.getElementById('nsfas-allowances');
  if (!el) return;
  el.innerHTML = `
    <div class="nsfas-allowance-grid">
      ${[
        ['Living', `R${NSFAS_DATA.monthly_living.toLocaleString()}/mo`, 'Universities & TVET'],
        ['Books', `R${NSFAS_DATA.books_annual.toLocaleString()}/yr`, 'Annual allocation'],
        ['Transport', `R${NSFAS_DATA.transport_monthly.toLocaleString()}/mo`, 'Commuting students'],
        ['Metro Catered Accom.', `R${NSFAS_DATA.accommodation_metro_catered.toLocaleString()}/yr`, 'Incl. disability cap'],
        ['Non-Catered Accom.', `R${NSFAS_DATA.accommodation_metro_noncatered.toLocaleString()}/yr`, 'Metro areas'],
        ['Annual Increase', `+${NSFAS_DATA.annual_total_increase}`, `From R${NSFAS_DATA.previous_annual.toLocaleString()} → R${NSFAS_DATA.current_annual.toLocaleString()}`],
      ].map(([type, amount, note]) => `
        <div class="allowance-item">
          <div class="allowance-type">${type}</div>
          <div class="allowance-amount">${amount}</div>
          <div class="allowance-note">${note}</div>
        </div>`).join('')}
    </div>
    <div class="mt-2" style="font-size:0.78rem;color:var(--text-muted)">
      Source: NSFAS 2025 · Applications for 2026 open · Household income ≤ R350,000/yr to qualify
    </div>`;
}

// ── LIVE NEWS ─────────────────────────────────────────────────────────────────
function fetchFinancialNews() {
  const stories = [
    { title: 'NSFAS confirms R14,600 annual allowance for 2025 academic year — a 46% increase', src: 'NSFAS', age: '2025' },
    { title: 'SARB holds repo rate at 8.25% as inflation remains within target band', src: 'South African Reserve Bank', age: '2025' },
    { title: 'Prime lending rate steady at 11.75% — relief for bond holders', src: 'BusinessTech', age: '2025' },
    { title: 'TFSA annual limit remains R36,000 for 2025; lifetime cap R500,000', src: 'SARS', age: '2025' },
    { title: 'CPI inflation eases to 4.4% — real investment returns improving', src: 'Stats SA', age: '2025' },
    { title: 'Rand strengthens against dollar amid improved trade balance data', src: 'Reuters SA', age: '2025' },
    { title: 'NSFAS 2026 applications now open — students urged to apply early', src: 'DHET', age: '2025' },
    { title: 'Load shedding financial impact: SA households spend R500–R2,000/mo on mitigation', src: 'EnergyMonitor', age: '2025' },
    { title: 'Stokvel sector holds an estimated R50 billion in savings annually', src: 'SA Reserve Bank', age: '2025' },
  ];

  const window_el = document.getElementById('news-window-body');
  if (window_el) {
    window_el.innerHTML = stories.map(s => `
      <div class="news-story">
        <div class="news-story-title">${s.title}</div>
        <div class="news-story-meta">
          <span>${s.src}</span>
          <span>${s.age}</span>
        </div>
      </div>`).join('');
  }

  const ticker = document.getElementById('ticker-inner');
  if (ticker) {
    const items = [...stories, ...stories].map(s => `<span class="news-item">📰 <strong>${s.src}:</strong> ${s.title}</span>`).join('');
    ticker.innerHTML = items;
  }
}

// ── TICKER ───────────────────────────────────────────────────────────────────
function startTickerAnimation() {
  // ticker animation handled by CSS
}

// ── TOAST ────────────────────────────────────────────────────────────────────
function toast(msg) {
  const container = document.querySelector('.toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = '✓ ' + msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ── INTEREST ENGINE CONTROLS ──────────────────────────────────────────────────
window.syncSlider = function(id, valueId, val, prefix, suffix) {
  const ts = STATE.timescale;
  if (id === 'ie-start')   ts.start   = +val;
  if (id === 'ie-monthly') ts.monthly = +val;
  if (id === 'ie-rate')    ts.rate    = +val;
  if (id === 'ie-years')   ts.years   = +val;
  document.getElementById(valueId).textContent = prefix + Number(val).toLocaleString('en-ZA') + suffix;
  setEl('ie-result', fmt(calcProjected(ts.start, ts.monthly, ts.rate/100, ts.years, ts.compound)));
  saveAll();
  updateGrowthChart();
  renderTimescale();
};

window.setCompound = function(val) {
  STATE.timescale.compound = val;
  document.querySelectorAll('.toggle-btn[data-compound]').forEach(b => b.classList.toggle('active', b.dataset.compound === String(val)));
  setEl('ie-result', fmt(calcProjected(STATE.timescale.start, STATE.timescale.monthly, STATE.timescale.rate/100, STATE.timescale.years, val)));
  updateGrowthChart();
  saveAll();
};

window.saveGroupData = function() {
  STATE.group.member1.name   = document.getElementById('m1-name')?.value   || 'Member 1';
  STATE.group.member1.income = parseFloat(document.getElementById('m1-income')?.value) || 0;
  STATE.group.member1.pct    = parseFloat(document.getElementById('m1-pct')?.value)    || 0;
  STATE.group.member2.name   = document.getElementById('m2-name')?.value   || 'Member 2';
  STATE.group.member2.income = parseFloat(document.getElementById('m2-income')?.value) || 0;
  STATE.group.member2.pct    = parseFloat(document.getElementById('m2-pct')?.value)    || 0;
  STATE.group.stokvel        = document.getElementById('stokvel-toggle')?.checked || false;
  STATE.group.stokvelAmount  = parseFloat(document.getElementById('stokvel-amount')?.value) || 1500;
  saveAll();
  renderGroupSplit();
  renderStrategies();
  toast('Group data saved ✓');
};

window.toggleSATaxYear = function() {
  renderTracker();
};

// Window resize redraws chart
window.addEventListener('resize', () => {
  if (document.getElementById('tab-growth')?.classList.contains('active')) updateGrowthChart();
});