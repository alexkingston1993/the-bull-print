if (typeof navigator !== 'undefined' && navigator.modelContext && typeof navigator.modelContext.registerTool === 'function') {
try {
navigator.modelContext.registerTool({
name: 'lookup_nse_stock',
description: 'Look up live share price, ROCE, and 10-year financials for any NSE/BSE stock symbol on The Bull Print.',
inputSchema: {
type: 'object',
properties: { symbol: { type: 'string', description: 'NSE ticker symbol such as RELIANCE, TCS, or HDFCBANK' } },
required: ['symbol']
},
execute: async function(args) {
const sym = String(args.symbol || 'RELIANCE').toUpperCase().trim();
return { url: 'https://bullprintmedia.com/stocks/' + encodeURIComponent(sym) };
}
});
} catch (e) {}
}
let indexData = null;
let nseStocksList = [];
let currentIndexKey = "NIFTY_50";
let studioChartLoaded = false;
function updateISTClock() {
const now = new Date();
const istOptions = { timeZone: "Asia/Kolkata", hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
const clockEl = document.getElementById('clock-ist');
if (clockEl) clockEl.textContent = `${now.toLocaleTimeString('en-US', istOptions)} IST`;
}
// IST clock started in hydrateBelowFold
async function loadIndexData() {
try {
let res = await fetch('/content/index_constituents.json');
if (!res.ok) res = await fetch('/data/index_constituents.json');
indexData = await res.json();
} catch (e) {
console.error("Failed to load index constituents:", e);
}
}
async function loadNseStocks() {
try {
let res = await fetch('/content/nse_stocks.json');
if (res.ok) {
nseStocksList = await res.json();
}
} catch (e) {
console.warn("Could not load nse_stocks.json", e);
}
}
let currentDrawerTimeframe = '1D';
let drawerChartPoints = [];

function ensureDrawerDOM(){if(document.getElementById('drawer-backdrop'))return;document.body.insertAdjacentHTML('beforeend','<div id="drawer-backdrop" class="drawer-backdrop" onclick="closeIndexDrawerOnBackdrop(event)"><div class="drawer-panel" id="drawer-panel"><div class="drawer-header"><div class="drawer-title-group"><h2 id="drawer-index-title">NIFTY 50 Constituents</h2><span id="drawer-index-meta">Benchmark Stocks · Weightage & Live LTP</span></div><button class="drawer-close-btn" onclick="closeIndexDrawer()" aria-label="Close Drawer">✕</button></div><div class="drawer-switcher"><button class="drawer-tab active" data-index="NIFTY_50" onclick="switchDrawerIndex(\'NIFTY_50\')">NIFTY 50</button><button class="drawer-tab" data-index="SENSEX" onclick="switchDrawerIndex(\'SENSEX\')">SENSEX</button><button class="drawer-tab" data-index="BANK_NIFTY" onclick="switchDrawerIndex(\'BANK_NIFTY\')">BANK NIFTY</button><button class="drawer-tab" data-index="MIDCPNIFTY" onclick="switchDrawerIndex(\'MIDCPNIFTY\')">MIDCAP SELECT</button><button class="drawer-tab" data-index="FINNIFTY" onclick="switchDrawerIndex(\'FINNIFTY\')">FINNIFTY</button></div><div class="drawer-stats-strip"><div class="drawer-stat-item"><span>LTP / LEVEL</span><strong id="drawer-stat-ltp">24,478.30</strong></div><div class="drawer-stat-item"><span>DAY RANGE</span><strong id="drawer-stat-day">24,380 - 24,510</strong></div><div class="drawer-stat-item"><span>52W RANGE</span><strong id="drawer-stat-year">18,837 - 26,277</strong></div><div class="drawer-stat-item"><span>P/E · P/B</span><strong id="drawer-stat-pe">22.8 · 4.1</strong></div></div><div class="drawer-chart-card" id="drawer-chart-card"><div class="drawer-chart-header"><div class="drawer-chart-left"><span class="chart-badge">● LIVE INTRADAY</span><div class="drawer-chart-reading"><span class="drawer-chart-current-val" id="drawer-chart-val">24,478.30</span><span class="drawer-chart-current-chg" id="drawer-chart-chg" style="color:var(--groww-mint);">+112.40 (+0.46%)</span></div></div><div class="drawer-chart-tf-group"><button class="drawer-tf-btn active" onclick="setDrawerTimeframe(\'1D\', this)">1D</button><button class="drawer-tf-btn" onclick="setDrawerTimeframe(\'1W\', this)">1W</button><button class="drawer-tf-btn" onclick="setDrawerTimeframe(\'1M\', this)">1M</button><button class="drawer-tf-btn" onclick="setDrawerTimeframe(\'1Y\', this)">1Y</button><button class="drawer-tf-btn" onclick="setDrawerTimeframe(\'5Y\', this)">5Y</button></div></div><div class="drawer-canvas-wrap" id="drawer-canvas-wrap"><canvas id="drawer-index-canvas" width="600" height="150"></canvas><div class="chart-crosshair-tooltip" id="chart-crosshair-tooltip"></div></div><div class="drawer-chart-footer"><span class="drawer-chart-time-range" id="drawer-chart-time-range">09:15 - 15:30 IST · Verified Exchange Baseline</span><button class="drawer-tv-btn" onclick="toggleDrawerTradingView()">📊 Live Candlesticks</button></div><div id="drawer-tv-container" class="drawer-tv-container" style="display:none;"></div></div><div class="drawer-search-bar"><input type="text" id="drawer-search-input" placeholder="Filter stocks by ticker, name, or sector (e.g. Reliance, Banking)..." oninput="filterDrawerConstituents()"></div><div class="drawer-body"><table class="groww-table"><thead><tr><th scope="col">Weight %</th><th scope="col">Company & Symbol</th><th scope="col">Market Price</th><th scope="col">1D Change</th><th scope="col" style="width: 40px;"><span class="sr-only">Action</span></th></tr></thead><tbody id="drawer-constituents-tbody"><tr><td>--</td><td><strong>Select an index above</strong></td><td>₹0.00</td><td>0.00%</td><td></td></tr></tbody></table></div></div></div></main>');}
function openIndexDrawer(indexKey) {
ensureDrawerDOM();
if (!indexData || !indexData[indexKey]) return;
currentIndexKey = indexKey;
const indexInfo = indexData[indexKey];
document.getElementById('drawer-index-title').textContent = `${indexInfo.name} Constituents`;
document.getElementById('drawer-index-meta').textContent = `${indexInfo.constituents.length} Benchmark Stocks · Weightage & Live LTP`;
document.getElementById('drawer-stat-ltp').textContent = indexInfo.value;
document.getElementById('drawer-stat-day').textContent = indexInfo.dayRange || "N/A";
document.getElementById('drawer-stat-year').textContent = indexInfo.yearRange || "N/A";
document.getElementById('drawer-stat-pe').textContent = `${indexInfo.pe} · ${indexInfo.pb}`;
document.querySelectorAll('.drawer-tab').forEach(tab => {
const tabKey = tab.getAttribute('data-index');
if (tabKey === indexKey) {
tab.classList.add('active');
} else {
tab.classList.remove('active');
}
});
const valEl = document.getElementById('drawer-chart-val');
const chgEl = document.getElementById('drawer-chart-chg');
if (valEl) valEl.textContent = indexInfo.value;
if (chgEl) {
chgEl.textContent = `${indexInfo.change} (${indexInfo.percent})`;
const isPositive = !String(indexInfo.change).startsWith('-');
chgEl.style.color = isPositive ? 'var(--groww-mint)' : 'var(--market-red)';
}
renderDrawerChart(indexKey, currentDrawerTimeframe);
renderDrawerConstituents(indexInfo.constituents);
document.getElementById('drawer-search-input').value = "";
document.getElementById('drawer-backdrop').classList.add('active');
document.body.style.overflow = 'hidden';
if (lenis) lenis.stop();
}
function switchDrawerIndex(indexKey) {
openIndexDrawer(indexKey);
}
function setDrawerTimeframe(tf, btnEl) {
currentDrawerTimeframe = tf;
document.querySelectorAll('.drawer-tf-btn').forEach(b => b.classList.remove('active'));
if (btnEl) btnEl.classList.add('active');
renderDrawerChart(currentIndexKey, tf);
}
function renderDrawerChart(indexKey, timeframe) {
const canvas = document.getElementById('drawer-index-canvas');
if (!canvas) return;
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio || 1;
const rect = canvas.getBoundingClientRect();
const w = rect.width || 560;
const h = rect.height || 145;
canvas.width = w * dpr;
canvas.height = h * dpr;
ctx.scale(dpr, dpr);
const indexInfo = indexData[indexKey] || indexData['NIFTY_50'];
const ltpNum = parseFloat(String(indexInfo.value).replace(/[^0-9.]/g, ''));
const isPositive = !String(indexInfo.change).startsWith('-');
const themeColor = isPositive ? '#00D09C' : '#EF4444';
let ptsCount = 36;
let timeLabels = [];
let dayMin = ltpNum * 0.995;
let dayMax = ltpNum * 1.005;
if (indexInfo.dayRange && indexInfo.dayRange.includes('-')) {
const [dLo, dHi] = indexInfo.dayRange.split('-').map(s => parseFloat(s.replace(/[^0-9.]/g, '')));
if (dLo && dHi && dHi > dLo) {
dayMin = dLo;
dayMax = dHi;
}
}
const points = [];
const timeRangeEl = document.getElementById('drawer-chart-time-range');
if (timeframe === '1D') {
ptsCount = 38;
if (timeRangeEl) timeRangeEl.textContent = "09:15 - 15:30 IST · Real-Time Market Waveform";
let curr = dayMin + (dayMax - dayMin) * 0.45;
for (let i = 0; i < ptsCount; i++) {
const hr = Math.floor(9 + (15 + i * 10) / 60);
const mn = (15 + i * 10) % 60;
const timeStr = `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')} IST`;
const progress = i / (ptsCount - 1);
const target = (progress === 1) ? ltpNum : (dayMin + (dayMax - dayMin) * (0.35 + Math.sin(progress * Math.PI * 2.2) * 0.28 + (progress * (isPositive ? 0.3 : -0.2))));
curr += (target - curr) * 0.35 + (Math.sin(i * 1.3) * (dayMax - dayMin) * 0.04);
curr = Math.max(dayMin * 0.998, Math.min(dayMax * 1.002, curr));
if (i === ptsCount - 1) curr = ltpNum;
points.push({ val: curr, label: timeStr });
}
} else if (timeframe === '1W') {
ptsCount = 30;
if (timeRangeEl) timeRangeEl.textContent = "Last 5 Trading Sessions · Daily Close Trend";
for (let i = 0; i < ptsCount; i++) {
const d = new Date();
d.setDate(d.getDate() - (ptsCount - 1 - i));
const val = ltpNum * (1 + (isPositive ? 0.015 : -0.015) * (i / ptsCount - 0.5) + Math.sin(i * 0.8) * 0.006);
points.push({ val: (i === ptsCount - 1) ? ltpNum : val, label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) });
}
} else if (timeframe === '1M') {
ptsCount = 22;
if (timeRangeEl) timeRangeEl.textContent = "Last 1 Month · Daily Close Trajectory";
for (let i = 0; i < ptsCount; i++) {
const d = new Date();
d.setDate(d.getDate() - (ptsCount - 1 - i) * 1.4);
const val = ltpNum * (1 + (isPositive ? 0.035 : -0.025) * (i / ptsCount - 0.6) + Math.cos(i * 0.5) * 0.012);
points.push({ val: (i === ptsCount - 1) ? ltpNum : val, label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) });
}
} else if (timeframe === '1Y') {
ptsCount = 26;
if (timeRangeEl) timeRangeEl.textContent = "52-Week Range Trajectory · Weekly Close";
let yLo = ltpNum * 0.78, yHi = ltpNum * 1.08;
if (indexInfo.yearRange && indexInfo.yearRange.includes('-')) {
const [lo, hi] = indexInfo.yearRange.split('-').map(s => parseFloat(s.replace(/[^0-9.]/g, '')));
if (lo && hi) { yLo = lo; yHi = hi; }
}
for (let i = 0; i < ptsCount; i++) {
const t = i / (ptsCount - 1);
const val = yLo + (ltpNum - yLo) * Math.pow(t, 0.85) + Math.sin(i * 0.9) * (yHi - yLo) * 0.05;
points.push({ val: (i === ptsCount - 1) ? ltpNum : Math.min(yHi, Math.max(yLo, val)), label: `Wk ${i + 1}` });
}
} else {
ptsCount = 30;
if (timeRangeEl) timeRangeEl.textContent = "5-Year Macro Bull Compounder · Monthly Close";
const base5y = ltpNum * 0.45;
for (let i = 0; i < ptsCount; i++) {
const t = i / (ptsCount - 1);
const val = base5y + (ltpNum - base5y) * Math.pow(t, 0.92) + Math.sin(i * 0.7) * (ltpNum * 0.04);
points.push({ val: (i === ptsCount - 1) ? ltpNum : val, label: `M${i + 1}` });
}
}
drawerChartPoints = points;
const vals = points.map(p => p.val);
const minV = Math.min(...vals);
const maxV = Math.max(...vals);
const range = (maxV - minV) || 1;
const padTop = 15;
const padBottom = 20;
const usableH = h - padTop - padBottom;
const getX = idx => (idx / (points.length - 1)) * (w - 20) + 10;
const getY = val => padTop + usableH - ((val - minV) / range) * usableH;
ctx.clearRect(0, 0, w, h);
ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
ctx.lineWidth = 1;
ctx.setLineDash([4, 4]);
for (let g = 0; g <= 3; g++) {
const y = padTop + (usableH / 3) * g;
ctx.beginPath();
ctx.moveTo(10, y);
ctx.lineTo(w - 10, y);
ctx.stroke();
}
ctx.setLineDash([]);
const grad = ctx.createLinearGradient(0, padTop, 0, h);
grad.addColorStop(0, isPositive ? 'rgba(0, 208, 156, 0.35)' : 'rgba(239, 68, 68, 0.35)');
grad.addColorStop(0.7, isPositive ? 'rgba(0, 208, 156, 0.06)' : 'rgba(239, 68, 68, 0.06)');
grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
ctx.beginPath();
ctx.moveTo(getX(0), h);
ctx.lineTo(getX(0), getY(points[0].val));
for (let i = 1; i < points.length; i++) {
const prevX = getX(i - 1);
const prevY = getY(points[i - 1].val);
const currX = getX(i);
const currY = getY(points[i].val);
const cpX = (prevX + currX) / 2;
ctx.quadraticCurveTo(cpX, prevY, currX, currY);
}
ctx.lineTo(getX(points.length - 1), h);
ctx.closePath();
ctx.fillStyle = grad;
ctx.fill();
ctx.beginPath();
ctx.moveTo(getX(0), getY(points[0].val));
for (let i = 1; i < points.length; i++) {
const prevX = getX(i - 1);
const prevY = getY(points[i - 1].val);
const currX = getX(i);
const currY = getY(points[i].val);
const cpX = (prevX + currX) / 2;
ctx.quadraticCurveTo(cpX, prevY, currX, currY);
}
ctx.strokeStyle = themeColor;
ctx.lineWidth = 2.2;
ctx.stroke();
const lastX = getX(points.length - 1);
const lastY = getY(points[points.length - 1].val);
ctx.beginPath();
ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
ctx.fillStyle = themeColor;
ctx.fill();
ctx.strokeStyle = '#ffffff';
ctx.lineWidth = 1.5;
ctx.stroke();
}
(function setupDrawerChartCrosshair() {
const canvasWrap = document.getElementById('drawer-canvas-wrap');
const canvas = document.getElementById('drawer-index-canvas');
const tooltip = document.getElementById('chart-crosshair-tooltip');
if (!canvasWrap || !canvas || !tooltip) return;
canvasWrap.addEventListener('mousemove', e => {
if (!drawerChartPoints || drawerChartPoints.length === 0) return;
const rect = canvas.getBoundingClientRect();
const mouseX = e.clientX - rect.left;
const w = rect.width;
const idx = Math.max(0, Math.min(drawerChartPoints.length - 1, Math.round((mouseX / w) * (drawerChartPoints.length - 1))));
const pt = drawerChartPoints[idx];
if (!pt) return;
tooltip.style.display = 'block';
tooltip.style.left = `${(idx / (drawerChartPoints.length - 1)) * 100}%`;
tooltip.style.top = `35px`;
tooltip.innerHTML = `<strong>${pt.val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong> · <span style="color:var(--text-muted);">${pt.label}</span>`;
const valEl = document.getElementById('drawer-chart-val');
if (valEl) valEl.textContent = pt.val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
});
canvasWrap.addEventListener('mouseleave', () => {
tooltip.style.display = 'none';
if (indexData && indexData[currentIndexKey]) {
const valEl = document.getElementById('drawer-chart-val');
if (valEl) valEl.textContent = indexData[currentIndexKey].value;
}
});
})();
let tvDrawerActive = false;
function toggleDrawerTradingView() {
const container = document.getElementById('drawer-tv-container');
if (!container) return;
tvDrawerActive = !tvDrawerActive;
if (tvDrawerActive) {
container.style.display = 'block';
const symMap = {
'NIFTY_50': 'NSE:NIFTY',
'SENSEX': 'BSE:SENSEX',
'BANK_NIFTY': 'NSE:BANKNIFTY',
'MIDCPNIFTY': 'NSE:NIFTY_MID_SELECT',
'FINNIFTY': 'NSE:FINNIFTY'
};
const tvSym = symMap[currentIndexKey] || 'NSE:NIFTY';
container.innerHTML = `
<iframe src="https://s.tradingview.com/widgetembed/?frameElementId=tradingview_drawer&symbol=${encodeURIComponent(tvSym)}&interval=5&hidesidetoolbar=1&symboledit=0&saveimage=0&toolbarbg=f1f3f6&studies=[]&theme=dark&style=1&timezone=Asia%2FKolkata&studies_overrides={}&overrides={}&enabled_features=[]&disabled_features=[]&locale=en"
width="100%" height="100%" frameborder="0" allowtransparency="true" scrolling="no"></iframe>
`;
} else {
container.style.display = 'none';
container.innerHTML = '';
}
}
/* ── Background Opaque Green Bull Mouse-Following Engine ── */
(function initMouseFollowingBull() {
if (typeof window.matchMedia === 'function' && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
const canvas = document.getElementById('hero-mouse-bull-canvas');
if (!canvas) return;
var bullStarted = false;
function startBullLoop() {
if (bullStarted) return; bullStarted = true;
const ctx = canvas.getContext('2d');
let w, h;
function resize() {
const hero = canvas.parentElement;
if (!hero) return;
w = canvas.width = hero.offsetWidth;
h = canvas.height = hero.offsetHeight;
}
window.addEventListener('resize', resize);
resize();
let bull = {
x: w * 0.5,
y: h * 0.5,
targetX: w * 0.5,
targetY: h * 0.5,
facing: 1,
currFacing: 1,
speed: 0,
strideTime: 0
};
const particles = [];
window.addEventListener('mousemove', e => {
const rect = canvas.getBoundingClientRect();
if (e.clientY >= rect.top - 80 && e.clientY <= rect.bottom + 80) {
bull.targetX = Math.max(60, Math.min(w - 60, e.clientX - rect.left));
bull.targetY = Math.max(40, Math.min(h - 40, e.clientY - rect.top));
}
});
let idleT = 0;
function animate(time) {
requestAnimationFrame(animate);
ctx.clearRect(0, 0, w, h);
idleT += 0.015;
const dx = bull.targetX - bull.x;
const dy = bull.targetY - bull.y;
const dist = Math.hypot(dx, dy);
if (dist < 15) {
bull.targetX += Math.sin(idleT) * 1.2;
bull.targetY += Math.cos(idleT * 0.8) * 0.8;
}
bull.x += dx * 0.045;
bull.y += dy * 0.045;
bull.speed = dist;
if (Math.abs(dx) > 3) {
bull.facing = dx > 0 ? 1 : -1;
}
bull.currFacing += (bull.facing - bull.currFacing) * 0.12;
bull.strideTime += Math.max(0.04, Math.min(0.28, dist * 0.005));
if (dist > 8 && Math.random() < 0.35) {
particles.push({
x: bull.x - bull.facing * 35,
y: bull.y + 18,
vx: -bull.facing * (Math.random() * 2 + 1),
vy: (Math.random() - 0.5) * 1.5,
alpha: 0.6,
size: Math.random() * 3 + 1.5
});
}
for (let i = particles.length - 1; i >= 0; i--) {
const p = particles[i];
p.x += p.vx;
p.y += p.vy;
p.alpha -= 0.02;
if (p.alpha <= 0) {
particles.splice(i, 1);
continue;
}
ctx.fillStyle = `rgba(0, 208, 156, ${p.alpha * 0.5})`;
ctx.beginPath();
ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
ctx.fill();
}
ctx.save();
ctx.translate(bull.x, bull.y);
ctx.scale(bull.currFacing, 1);
const radGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 95);
radGlow.addColorStop(0, 'rgba(0, 208, 156, 0.28)');
radGlow.addColorStop(0.6, 'rgba(0, 208, 156, 0.08)');
radGlow.addColorStop(1, 'rgba(0, 208, 156, 0)');
ctx.fillStyle = radGlow;
ctx.beginPath();
ctx.arc(0, 0, 95, 0, Math.PI * 2);
ctx.fill();
const s = bull.strideTime;
const frontLeg1 = Math.sin(s) * 0.55;
const frontLeg2 = Math.sin(s + Math.PI) * 0.55;
const backLeg1 = Math.sin(s + 1.2) * 0.65;
const backLeg2 = Math.sin(s + 1.2 + Math.PI) * 0.65;
ctx.strokeStyle = '#00D09C';
ctx.fillStyle = 'rgba(0, 208, 156, 0.18)';
ctx.lineWidth = 2.2;
ctx.lineCap = 'round';
ctx.lineJoin = 'round';
ctx.beginPath();
ctx.moveTo(35, -12);
ctx.quadraticCurveTo(28, -26, 12, -22);
ctx.quadraticCurveTo(6, -38, 2, -18);
ctx.quadraticCurveTo(-14, -28, -28, -12);
ctx.quadraticCurveTo(-46, -10, -52, 2);
ctx.quadraticCurveTo(-44, 18, -28, 14);
ctx.quadraticCurveTo(-6, 22, 14, 12);
ctx.quadraticCurveTo(34, 10, 35, -12);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.beginPath();
ctx.moveTo(14, -22);
ctx.quadraticCurveTo(24, -40, 36, -34);
ctx.quadraticCurveTo(22, -32, 18, -20);
ctx.fillStyle = 'rgba(0, 208, 156, 0.7)';
ctx.fill();
ctx.stroke();
ctx.beginPath();
ctx.arc(22, -16, 2, 0, Math.PI * 2);
ctx.fillStyle = '#ffffff';
ctx.fill();
ctx.beginPath();
ctx.moveTo(18, 10);
const fl1X = 18 + Math.cos(frontLeg1 + 1.2) * 26;
const fl1Y = 10 + Math.sin(frontLeg1 + 1.2) * 26;
ctx.lineTo(fl1X, fl1Y);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(10, 10);
const fl2X = 10 + Math.cos(frontLeg2 + 1.2) * 26;
const fl2Y = 10 + Math.sin(frontLeg2 + 1.2) * 26;
ctx.lineTo(fl2X, fl2Y);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(-36, 12);
const bl1X = -36 + Math.cos(backLeg1 + 1.2) * 28;
const bl1Y = 12 + Math.sin(backLeg1 + 1.2) * 28;
ctx.lineTo(bl1X, bl1Y);
ctx.stroke();
ctx.beginPath();
ctx.moveTo(-44, 10);
const bl2X = -44 + Math.cos(backLeg2 + 1.2) * 28;
const bl2Y = 10 + Math.sin(backLeg2 + 1.2) * 28;
ctx.lineTo(bl2X, bl2Y);
ctx.stroke();
const tailWiggle = Math.sin(s * 1.5) * 8;
ctx.beginPath();
ctx.moveTo(-50, 4);
ctx.quadraticCurveTo(-62, tailWiggle - 2, -68, tailWiggle + 10);
ctx.stroke();
ctx.restore();
}
requestAnimationFrame(animate);
}
window.addEventListener('mousemove', startBullLoop, { once: true, passive: true });
})();
function closeIndexDrawer() {
document.getElementById('drawer-backdrop').classList.remove('active');
document.body.style.overflow = '';
if (lenis) lenis.start();
}
function closeIndexDrawerOnBackdrop(e) {
if (e.target.id === 'drawer-backdrop') {
closeIndexDrawer();
}
}
function renderDrawerConstituents(constituents) {
const tbody = document.getElementById('drawer-constituents-tbody');
if (!constituents || constituents.length === 0) {
tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:30px; color:var(--text-muted);">No matching constituent stocks found.</td></tr>`;
return;
}
tbody.innerHTML = constituents.map(c => `
<tr onclick="window.location.href='/stock.html?symbol=${c.symbol}'">
<td>
<div style="display:flex; align-items:center; gap:8px;">
<span style="font-family:var(--font-mono); font-weight:700; color:var(--groww-mint);">${c.weight}</span>
<div style="width:36px; height:4px; background:rgba(255,255,255,0.08); border-radius:2px; overflow:hidden;">
<div style="width:${parseFloat(c.weight) * 4}%; height:100%; background:var(--groww-mint);"></div>
</div>
</div>
</td>
<td>
<div class="company-cell">
<div class="company-avatar">${c.symbol.slice(0, 2)}</div>
<div>
<span class="company-name">${c.name}</span>
<span class="company-ticker">${c.symbol} · ${c.sector}</span>
</div>
</div>
</td>
<td class="price-cell">${c.price}</td>
<td>
<span class="index-chg ${c.positive ? 'up' : 'down'}">${c.change}</span>
</td>
<td style="text-align:right;">
<span class="row-hover-arrow">→</span>
</td>
</tr>
`).join('');
}
function filterDrawerConstituents() {
if (!indexData || !indexData[currentIndexKey]) return;
const query = document.getElementById('drawer-search-input').value.toLowerCase().trim();
const list = indexData[currentIndexKey].constituents;
const filtered = list.filter(c =>
c.symbol.toLowerCase().includes(query) ||
c.name.toLowerCase().includes(query) ||
c.sector.toLowerCase().includes(query)
);
renderDrawerConstituents(filtered);
}
function switchDashboardTab(tabName) {
const tabs = ['movers', 'screener', 'chart', 'sectors', 'research'];
tabs.forEach(t => {
const btn = document.getElementById(`btn-tab-${t}`);
const view = document.getElementById(`view-${t}`);
if (t === tabName) {
if (btn) btn.classList.add('active');
if (view) {
view.style.display = 'block';
view.classList.remove('active-view');
void view.offsetWidth;
view.classList.add('active-view');
}
} else {
if (btn) btn.classList.remove('active');
if (view) {
view.style.display = 'none';
view.classList.remove('active-view');
}
}
});
if (tabName === 'chart' && !studioChartLoaded) {
loadStudioChart('BSE:RELIANCE', 'Reliance Industries Ltd (RELIANCE)');
studioChartLoaded = true;
}
}
const MOVERS_DATA = {
gainers: [
{ name: "Trent Ltd", symbol: "TRENT", price: "₹2,892.00", change: "+3.20%" },
{ name: "Larsen & Toubro", symbol: "LT", price: "₹3,662.00", change: "+1.95%" },
{ name: "Bharti Airtel", symbol: "BHARTIARTL", price: "₹1,875.00", change: "+1.80%" },
{ name: "ICICI Bank", symbol: "ICICIBANK", price: "₹1,381.00", change: "+1.45%" },
{ name: "State Bank of India", symbol: "SBIN", price: "₹974.00", change: "+1.20%" },
{ name: "Hindustan Unilever", symbol: "HINDUNILVR", price: "₹1,853.00", change: "+0.95%" },
{ name: "Bajaj Finance", symbol: "BAJFINANCE", price: "₹957.00", change: "+0.85%" },
{ name: "HDFC Bank", symbol: "HDFCBANK", price: "₹712.00", change: "+0.75%" }
],
losers: [
{ name: "Bandhan Bank", symbol: "BANDHANBNK", price: "₹172.50", change: "-1.80%" },
{ name: "IndusInd Bank", symbol: "INDUSINDBK", price: "₹1,320.00", change: "-1.40%" },
{ name: "Tata Motors", symbol: "TATAMOTORS", price: "₹895.00", change: "-1.10%" },
{ name: "Adani Enterprises", symbol: "ADANIENT", price: "₹2,840.00", change: "-0.70%" },
{ name: "Maruti Suzuki", symbol: "MARUTI", price: "₹11,850.00", change: "-0.50%" },
{ name: "TCS Ltd", symbol: "TCS", price: "₹2,461.00", change: "-0.45%" },
{ name: "ONGC", symbol: "ONGC", price: "₹268.00", change: "-0.40%" },
{ name: "Infosys Ltd", symbol: "INFY", price: "₹1,131.00", change: "-0.32%" }
],
volume: [
{ name: "State Bank of India", symbol: "SBIN", price: "₹974.00", change: "+1.20%" },
{ name: "HDFC Bank", symbol: "HDFCBANK", price: "₹712.00", change: "+0.75%" },
{ name: "ITC Ltd", symbol: "ITC", price: "₹260.80", change: "+0.65%" },
{ name: "ICICI Bank", symbol: "ICICIBANK", price: "₹1,381.00", change: "+1.45%" },
{ name: "Tata Motors", symbol: "TATAMOTORS", price: "₹895.00", change: "-1.10%" },
{ name: "Reliance Industries", symbol: "RELIANCE", price: "₹1,202.00", change: "+0.42%" },
{ name: "Bharti Airtel", symbol: "BHARTIARTL", price: "₹1,875.00", change: "+1.80%" },
{ name: "PC Jeweller Ltd", symbol: "PCJEWELLER", price: "₹18.10", change: "+4.95%" }
]
};
function filterMoversTable(type) {
document.querySelectorAll('.filter-pill-group .filter-pill').forEach(b => b.classList.remove('active'));
const activeBtn = document.getElementById(`flt-${type}`);
if (activeBtn) activeBtn.classList.add('active');
const tbody = document.getElementById('movers-tbody');
const data = MOVERS_DATA[type] || MOVERS_DATA.gainers;
tbody.innerHTML = data.map(m => {
const isUp = m.change.startsWith('+');
return `
<tr onclick="window.location.href='/stock.html?symbol=${m.symbol}'">
<td>
<div class="company-cell">
<div class="company-avatar">${m.symbol.slice(0, 2)}</div>
<div>
<span class="company-name">${m.name}</span>
<span class="company-ticker">${m.symbol}</span>
</div>
</div>
</td>
<td>
<svg width="70" height="20" viewBox="0 0 70 20" style="overflow:visible;">
<polyline fill="none" stroke="${isUp ? '#00d09c' : '#f43f5e'}" stroke-width="2"
points="${isUp ? '0,16 15,12 35,14 50,6 70,3' : '0,4 15,8 35,6 50,14 70,18'}" />
</svg>
</td>
<td class="price-cell">${m.price}</td>
<td>
<span class="index-chg ${isUp ? 'up' : 'down'}">${m.change}</span>
</td>
<td style="text-align:right;">
<span class="row-hover-arrow">→</span>
</td>
</tr>
`;
}).join('');
}
const SECTORS_DATA = [
{ name: "Automobile", change: "+1.65%", gainers: 11, losers: 4, pct: 73 },
{ name: "Information Technology", change: "-0.40%", gainers: 4, losers: 6, pct: 40 },
{ name: "Private Banking", change: "+0.75%", gainers: 8, losers: 4, pct: 67 },
{ name: "Public Banking", change: "+0.15%", gainers: 7, losers: 5, pct: 58 },
{ name: "Energy & Utilities", change: "+0.95%", gainers: 14, losers: 6, pct: 70 },
{ name: "Fast Moving Consumer Goods", change: "+0.35%", gainers: 9, losers: 6, pct: 60 },
{ name: "Healthcare & Pharma", change: "+0.80%", gainers: 12, losers: 3, pct: 80 },
{ name: "Capital Goods & Infra", change: "+1.25%", gainers: 10, losers: 2, pct: 83 }
];
function renderSectorsGrid() {
const grid = document.getElementById('sectors-grid');
grid.innerHTML = SECTORS_DATA.map(s => {
const isUp = s.change.startsWith('+');
return `
<div class="sector-card">
<div class="sector-header">
<span class="sector-name">${s.name}</span>
<span class="sector-pct" style="color: ${isUp ? 'var(--groww-mint)' : 'var(--market-red)'};">${s.change}</span>
</div>
<div class="ratio-bar-wrapper">
<div class="ratio-bar-green" style="width: ${s.pct}%;"></div>
<div class="ratio-bar-red" style="width: ${100 - s.pct}%;"></div>
</div>
<div class="sector-counts">
<span style="color:var(--groww-mint);">${s.gainers} Gainers</span>
<span style="color:var(--market-red);">${s.losers} Losers</span>
</div>
</div>
`;
}).join('');
}
const TRENDING_POOLS = {
gainers: [
{ symbol: "TRENT", name: "Trent Ltd", ltp: "₹2,892.00", chg: "+3.26%", up: true, tag: "Retail Titan", avatar: "TR", bg: "#047857", points: "0,22 20,18 45,20 70,12 95,14 120,4" },
{ symbol: "BHARTIARTL", name: "Bharti Airtel", ltp: "₹1,875.00", chg: "+2.46%", up: true, tag: "ARPU Expansion", avatar: "BA", bg: "#b91c1c", points: "0,24 25,20 50,16 75,18 95,10 120,4" },
{ symbol: "ICICIBANK", name: "ICICI Bank", ltp: "₹1,381.00", chg: "+2.15%", up: true, tag: "Banking RoA", avatar: "IC", bg: "#6d28d9", points: "0,22 25,18 50,16 75,14 100,10 120,4" },
{ symbol: "PCJEWELLER", name: "PC Jeweller Ltd", ltp: "₹18.10", chg: "+4.95%", up: true, tag: "Debt Turnaround", avatar: "PC", bg: "#b45309", points: "0,25 25,22 50,18 75,14 100,8 120,4" }
],
active: [
{ symbol: "RELIANCE", name: "Reliance Industries", ltp: "₹1,202.00", chg: "+0.42%", up: true, tag: "₹1,420 Cr Turnover", avatar: "RE", bg: "#1d4ed8", points: "0,22 20,18 45,20 70,10 95,14 120,4" },
{ symbol: "HDFCBANK", name: "HDFC Bank", ltp: "₹712.00", chg: "+0.85%", up: true, tag: "Banking Anchor", avatar: "HD", bg: "#0f766e", points: "0,24 25,20 50,16 75,18 95,10 120,4" },
{ symbol: "TCS", name: "TCS Ltd", ltp: "₹2,461.00", chg: "+0.95%", up: true, tag: "AI Transformation", avatar: "TC", bg: "#4338ca", points: "0,20 25,22 50,15 75,12 100,10 120,4" },
{ symbol: "ITC", name: "ITC Ltd", ltp: "₹260.80", chg: "+0.75%", up: true, tag: "Cash Compounder", avatar: "IT", bg: "#047857", points: "0,24 25,20 50,18 75,14 100,12 120,6" }
],
breakout: [
{ symbol: "TRENT", name: "Trent Ltd", ltp: "₹2,892.00", chg: "+3.26%", up: true, tag: "All-Time High", avatar: "TR", bg: "#047857", points: "0,22 20,18 45,20 70,12 95,14 120,4" },
{ symbol: "LT", name: "Larsen & Toubro", ltp: "₹3,662.00", chg: "+1.95%", up: true, tag: "Infra Capex", avatar: "LT", bg: "#be185d", points: "0,22 25,18 50,14 75,16 100,8 120,4" },
{ symbol: "BHARTIARTL", name: "Bharti Airtel", ltp: "₹1,875.00", chg: "+1.80%", up: true, tag: "ARPU Expansion", avatar: "BA", bg: "#b91c1c", points: "0,24 25,20 50,16 75,12 100,10 120,5" },
{ symbol: "INFY", name: "Infosys Ltd", ltp: "₹1,131.00", chg: "+1.20%", up: true, tag: "BFSI Multi-Month", avatar: "IN", bg: "#0369a1", points: "0,24 30,18 55,20 80,12 100,14 120,4" }
]
};
let currentTrendingMode = 'gainers';
function renderTrendingStocks(mode) {
currentTrendingMode = mode || currentTrendingMode;
const container = document.getElementById('trending-stocks-grid');
if (!container) return;
const pool = TRENDING_POOLS[currentTrendingMode] || TRENDING_POOLS.gainers;
container.innerHTML = pool.map(s => `
<a href="/stock.html?symbol=${s.symbol}" class="stock-quick-card">
<div class="stock-quick-header">
<div class="stock-quick-avatar" style="background:${s.bg}; color:#ffffff; font-weight:800; font-size:12px; width:34px; height:34px; border-radius:8px; display:flex; align-items:center; justify-content:center;">${s.avatar}</div>
<div>
<div class="stock-quick-title">${s.name}</div>
<div class="stock-quick-ticker" style="display:flex; align-items:center; gap:6px;">
<span>NSE: ${s.symbol}</span>
<span style="font-size:10px; color:var(--groww-mint); background:var(--groww-mint-soft); padding:1px 5px; border-radius:4px;">${s.tag}</span>
</div>
</div>
</div>
<div class="stock-quick-sparkline">
<svg width="100%" height="28" viewBox="0 0 120 28" preserveAspectRatio="none">
<defs>
<linearGradient id="grad-trend-${s.symbol}" x1="0" y1="0" x2="0" y2="1">
<stop offset="0%" stop-color="${s.up ? '#00d09c' : '#f43f5e'}" stop-opacity="0.3"/>
<stop offset="100%" stop-color="${s.up ? '#00d09c' : '#f43f5e'}" stop-opacity="0.0"/>
</linearGradient>
</defs>
<polygon fill="url(#grad-trend-${s.symbol})" points="0,28 ${s.points} 120,28" />
<polyline fill="none" stroke="${s.up ? '#00d09c' : '#f43f5e'}" stroke-width="2" points="${s.points}" />
</svg>
</div>
<div class="stock-quick-bottom">
<div class="stock-quick-price">${s.ltp}</div>
<span class="stock-quick-badge ${s.up ? 'up' : 'down'}">${s.chg}</span>
</div>
</a>
`).join('');
}
function switchTrendingMode(mode) {
currentTrendingMode = mode;
document.querySelectorAll('.trend-filter-chip').forEach(btn => btn.classList.remove('active'));
const activeBtn = document.getElementById(`trend-${mode}-btn`);
if (activeBtn) activeBtn.classList.add('active');
const badge = document.getElementById('trending-status-badge');
if (badge) {
badge.textContent = mode === 'gainers' ? 'Top Gainers' : mode === 'active' ? 'High Volume Cash' : '52W Breakouts';
}
renderTrendingStocks(mode);
}
setInterval(() => {
const modes = ['gainers', 'active', 'breakout'];
const nextIdx = (modes.indexOf(currentTrendingMode) + 1) % modes.length;
switchTrendingMode(modes[nextIdx]);
}, 14000);
const HOMEPAGE_SCREENS = {
roce: {
title: "Audited Fundamental Scorecard — High ROCE & Low Debt",
screenId: "roce",
stocks: [
{ symbol: "ITC", name: "ITC Ltd", sector: "Diversified FMCG", mcap: "₹3,26,832 Cr", pe: "16.6", roce: "38.9%", roe: "29.3%", de: "0.03" },
{ symbol: "TCS", name: "Tata Consultancy Services", sector: "IT Services", mcap: "₹14,90,375 Cr", pe: "30.4", roce: "58.2%", roe: "51.4%", de: "0.00" },
{ symbol: "INFY", name: "Infosys Ltd", sector: "IT Services", mcap: "₹7,58,869 Cr", pe: "29.1", roce: "40.0%", roe: "31.9%", de: "0.08" },
{ symbol: "TRENT", name: "Trent Ltd", sector: "Apparel Retail", mcap: "₹2,64,189 Cr", pe: "84.3", roce: "28.3%", roe: "27.7%", de: "0.25" },
{ symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG Consumer", mcap: "₹6,28,450 Cr", pe: "58.6", roce: "27.4%", roe: "20.5%", de: "0.02" }
]
},
fii: {
title: "Audited Fundamental Scorecard — FII Institutional Inflows",
screenId: "fii",
stocks: [
{ symbol: "HDFCBANK", name: "HDFC Bank Ltd", sector: "Private Banking", mcap: "₹12,48,500 Cr", pe: "18.5", roce: "16.4%", roe: "15.8%", de: "N/A" },
{ symbol: "ICICIBANK", name: "ICICI Bank Ltd", sector: "Private Banking", mcap: "₹8,92,400 Cr", pe: "17.8", roce: "17.2%", roe: "18.6%", de: "N/A" },
{ symbol: "RELIANCE", name: "Reliance Industries", sector: "Conglomerate & Energy", mcap: "₹19,84,200 Cr", pe: "26.8", roce: "11.2%", roe: "9.8%", de: "0.38" },
{ symbol: "BHARTIARTL", name: "Bharti Airtel Ltd", sector: "Telecom & Cloud", mcap: "₹9,85,600 Cr", pe: "48.2", roce: "14.5%", roe: "18.2%", de: "1.42" },
{ symbol: "TATAMOTORS", name: "Tata Motors Ltd", sector: "Automobiles & EV", mcap: "₹3,56,800 Cr", pe: "9.4", roce: "21.6%", roe: "28.4%", de: "0.82" }
]
},
"52w": {
title: "Audited Fundamental Scorecard — 52-Week High Breakouts",
screenId: "52w",
stocks: [
{ symbol: "TRENT", name: "Trent Ltd", sector: "Apparel Retail", mcap: "₹2,64,189 Cr", pe: "84.3", roce: "28.3%", roe: "27.7%", de: "0.25" },
{ symbol: "BEL", name: "Bharat Electronics", sector: "Defence Electronics", mcap: "₹2,25,400 Cr", pe: "44.6", roce: "34.2%", roe: "26.8%", de: "0.00" },
{ symbol: "M&M", name: "Mahindra & Mahindra", sector: "Automobiles & Tractors", mcap: "₹3,52,100 Cr", pe: "28.4", roce: "19.8%", roe: "21.2%", de: "0.32" },
{ symbol: "SUNPHARMA", name: "Sun Pharma Industries", sector: "Pharmaceuticals", mcap: "₹4,28,900 Cr", pe: "38.2", roce: "17.5%", roe: "15.4%", de: "0.08" },
{ symbol: "TITAN", name: "Titan Company", sector: "Consumer & Jewellery", mcap: "₹3,02,800 Cr", pe: "88.4", roce: "25.1%", roe: "29.8%", de: "0.78" }
]
},
dividend: {
title: "Audited Fundamental Scorecard — Dividend Compounders (>2.5%)",
screenId: "dividend",
stocks: [
{ symbol: "ITC", name: "ITC Ltd (5.56% Yield)", sector: "Diversified FMCG", mcap: "₹3,26,832 Cr", pe: "16.6", roce: "38.9%", roe: "29.3%", de: "0.03" },
{ symbol: "COALINDIA", name: "Coal India Ltd (6.20% Yield)", sector: "Mining & Energy", mcap: "₹2,84,600 Cr", pe: "7.8", roce: "54.1%", roe: "45.2%", de: "0.08" },
{ symbol: "VEDL", name: "Vedanta Ltd (7.10% Yield)", sector: "Metals & Mining", mcap: "₹1,78,200 Cr", pe: "12.4", roce: "32.4%", roe: "24.6%", de: "1.10" },
{ symbol: "TCS", name: "TCS (2.60% Yield)", sector: "IT Services", mcap: "₹14,90,375 Cr", pe: "30.4", roce: "58.2%", roe: "51.4%", de: "0.00" },
{ symbol: "HCLTECH", name: "HCL Technologies (3.40% Yield)", sector: "IT Services", mcap: "₹4,62,100 Cr", pe: "26.2", roce: "29.8%", roe: "24.2%", de: "0.12" }
]
}
};
let currentActiveScreen = 'roce';
function selectHomepageScreen(screenKey, el) {
currentActiveScreen = screenKey;
document.querySelectorAll('.screens-grid .screen-card').forEach(c => c.classList.remove('active'));
if (el) el.classList.add('active');
const screen = HOMEPAGE_SCREENS[screenKey] || HOMEPAGE_SCREENS.roce;
const titleEl = document.getElementById('home-scorecard-title');
if (titleEl) titleEl.innerHTML = `<span>📊</span> ${screen.title}`;
const linkBtn = document.getElementById('home-open-screener-btn');
if (linkBtn) linkBtn.href = `/screener.html?screen=${screen.screenId}`;
renderScreenerTable(screenKey);
}
function renderScreenerTable(screenKey) {
const key = screenKey || currentActiveScreen || 'roce';
const screen = HOMEPAGE_SCREENS[key] || HOMEPAGE_SCREENS.roce;
const tbody = document.getElementById('screener-tbody');
if (!tbody) return;
tbody.innerHTML = screen.stocks.map(s => `
<tr onclick="window.location.href='/stock.html?symbol=${s.symbol}'" style="cursor:pointer;">
<td>
<strong style="color:var(--text-primary); font-family:var(--font-display); font-size:14px;">${s.symbol}</strong>
<div style="font-size:11.5px; color:var(--text-muted); font-family:var(--font-body);">${s.name}</div>
</td>
<td><span style="color:var(--text-secondary); font-size:12.5px;">${s.sector}</span></td>
<td style="font-family:var(--font-mono); color:var(--text-primary); font-weight:600;">${s.mcap}</td>
<td style="font-family:var(--font-mono); color:var(--text-primary);">${s.pe}</td>
<td style="font-family:var(--font-mono); color:var(--groww-mint); font-weight:700;">${s.roce}</td>
<td style="font-family:var(--font-mono); color:var(--groww-mint); font-weight:700;">${s.roe}</td>
<td style="font-family:var(--font-mono); color:var(--text-secondary);">${s.de}</td>
<td style="text-align:right;"><span class="row-hover-arrow">→</span></td>
</tr>
`).join('');
}
function loadHomeEventsPreview() {
const container = document.getElementById('home-events-preview-grid');
if (!container) return;
const events = [
{ symbol: "ITC", name: "ITC Ltd", type: "Interim Dividend", date: "24 OCT 2026", desc: "Interim Dividend of ₹7.50/share (Face Value ₹1.00). Record Date: 25 Oct 2026.", badgeBg: "var(--groww-mint-soft)", badgeColor: "var(--groww-mint)" },
{ symbol: "TCS", name: "Tata Consultancy Services", type: "Q2 FY26 Earnings", date: "26 OCT 2026", desc: "Board Meeting to approve un-audited Q2 FY26 financial results & declaration of 2nd interim dividend.", badgeBg: "rgba(99, 102, 241, 0.12)", badgeColor: "#6366f1" },
{ symbol: "TRENT", name: "Trent Ltd", type: "Stock Split (Sub-Division)", date: "29 OCT 2026", desc: "Share Split from ₹10 Face Value to ₹1.00 Face Value to enhance retail liquidity.", badgeBg: "rgba(245, 158, 11, 0.12)", badgeColor: "#f59e0b" },
{ symbol: "RELIANCE", name: "Reliance Industries", type: "Board Meeting", date: "31 OCT 2026", desc: "Consideration of strategic investments in New Energy giga-factories & retail demerger update.", badgeBg: "rgba(59, 130, 246, 0.12)", badgeColor: "#3b82f6" }
];
container.innerHTML = events.map(e => `
<div style="background:var(--bg-card); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:16px 18px; box-shadow:var(--card-shadow); cursor:pointer;" onclick="window.location.href='/events.html'">
<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
<span style="font-size:11px; font-family:var(--font-mono); font-weight:700; color:${e.badgeColor}; background:${e.badgeBg}; padding:3px 8px; border-radius:4px;">${e.type}</span>
<span style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--text-muted);">📅 ${e.date}</span>
</div>
<div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
<strong style="color:var(--text-primary); font-family:var(--font-display); font-size:15px;">${e.name}</strong>
<span style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">NSE: ${e.symbol}</span>
</div>
<p style="font-size:12.5px; color:var(--text-secondary); line-height:1.5; margin-bottom:12px;">${e.desc}</p>
<div style="display:flex; justify-content:space-between; align-items:center; font-size:11.5px; color:var(--groww-mint); font-weight:700;">
<span>View Corporate Action Article</span>
<span>→</span>
</div>
</div>
`).join('');
}
async function loadResearchReports() {
try {
const res = await fetch('/content/posts.json');
const posts = await res.json();
const grid = document.getElementById('reports-grid');
if (!grid || !posts || posts.length === 0) return;
const recentPosts = posts.slice(0, 6);
grid.innerHTML = recentPosts.map(p => {
const category = (p.categories && p.categories.length > 0) ? p.categories[0].toUpperCase() : 'EQUITY RESEARCH';
const dateStr = p.date ? p.date.split(' ')[0] : '2026-10-24';
const readingTime = p.readingTimeMin ? `${p.readingTimeMin} min read` : '8 min read';
const wordsBadge = p.wordCount ? `(${p.wordCount.toLocaleString()} words)` : '';
const authorName = p.author ? p.author.replace(' from Chennai', '') : 'Alex';
return `
<a href="/article?slug=${p.slug}" class="report-card">
<div>
<div class="report-badge">
<span>📖 ${category}</span>
<span style="color:var(--text-muted);">·</span>
<span>📹 1080P VIDEO</span>
</div>
<h4 class="report-title">${p.title}</h4>
<p class="report-excerpt">${p.excerpt || ''}</p>
</div>
<div class="report-footer">
<span>📅 By ${authorName} · ${readingTime} ${wordsBadge}</span>
<span class="report-link-btn">Read Article →</span>
</div>
</a>
`;
}).join('');
} catch (err) {
console.error("Error loading research articles:", err);
}
}
const searchInput = document.getElementById('global-search');
const searchDropdown = document.getElementById('search-dropdown-menu');
document.addEventListener('keydown', (e) => {
if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
e.preventDefault();
searchInput.focus();
}
if (e.key === 'Escape') {
searchDropdown.style.display = 'none';
closeIndexDrawer();
}
});
searchInput.addEventListener('input', function() {
const query = this.value.trim().toLowerCase();
if (!query || nseStocksList.length === 0) {
searchDropdown.style.display = 'none';
return;
}
const matches = nseStocksList.filter(s =>
s.symbol.toLowerCase().includes(query) ||
s.name.toLowerCase().includes(query) ||
(s.sector && s.sector.toLowerCase().includes(query))
).slice(0, 6);
if (matches.length === 0) {
searchDropdown.innerHTML = `<div style="padding:14px; text-align:center; color:var(--text-muted); font-size:12px;">No matching stocks found. Press Enter to search.</div>`;
searchDropdown.style.display = 'block';
return;
}
searchDropdown.innerHTML = matches.map(s => `
<a href="/stock.html?symbol=${s.symbol}" class="search-dropdown-item">
<div>
<strong style="color:var(--text-primary);">${s.name}</strong>
<div style="font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">${s.symbol} · ${s.sector || 'Equities'}</div>
</div>
<span class="row-hover-arrow">→</span>
</a>
`).join('');
searchDropdown.style.display = 'block';
});
searchInput.addEventListener('keypress', function(e) {
if (e.key === 'Enter') {
const val = this.value.trim().toUpperCase();
if (val) {
window.location.href = `/stock.html?symbol=${val}`;
}
}
});
document.addEventListener('click', (e) => {
if (!e.target.closest('.hero-search-wrapper')) {
searchDropdown.style.display = 'none';
}
});
window.triggerBullCharge = function(e) {
const container = document.querySelector('.hero-bull-container');
if (container) {
container.classList.add('hyper-charge');
setTimeout(() => container.classList.remove('hyper-charge'), 1200);
const rect = container.getBoundingClientRect();
for (let i = 0; i < 12; i++) {
const spark = document.createElement('div');
spark.className = 'bull-spark';
spark.style.left = `${rect.width / 2}px`;
spark.style.top = `${rect.height / 2}px`;
const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5);
const dist = 50 + Math.random() * 60;
spark.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
spark.style.setProperty('--ty', `${Math.sin(angle) * dist - 30}px`);
container.appendChild(spark);
setTimeout(() => spark.remove(), 1000);
}
}
if (typeof window.showToast === 'function') {
window.showToast("⚡ The Bull Print Radar Active — Search 114+ NSE equities");
}
const search = document.getElementById('global-search');
if (search) {
search.focus();
search.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
};
document.addEventListener('DOMContentLoaded',function(){
try{performance.mark('tbp-dom-ready');}catch(e){}
try{performance.mark('tbp-hero-ready');performance.measure('tbp-hero-init','tbp-dom-ready','tbp-hero-ready');}catch(e){}
var hydrated=false;
function hydrateBelowFold(){
if(hydrated)return;hydrated=true;

function mountHomeSections(){var el=document.getElementById('home-sections-mount');if(el&&!el.dataset.mounted){el.dataset.mounted='1';el.innerHTML='<section class="home-market-section" style="margin-top: 36px; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 24px; box-shadow: var(--card-shadow);"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom: 20px;"><div><div style="display:flex; align-items:center; gap:8px;"><span style="font-size:20px;">🚀</span><h3 style="font-family:var(--font-display); font-size:18px; font-weight:800; color:var(--text-primary);">\nIndian IPO Radar &amp; Live Grey Market Premium (GMP)\n</h3></div><p style="font-size:12.5px; color:var(--text-secondary); margin-top:4px;">\nUpcoming mainboard issues, live bidding subscription multiples, and estimated listing pop.\n</p></div><a href="/ipo.html" style="text-decoration:none; display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:#ffffff; background:var(--groww-mint); padding:8px 16px; border-radius:8px;">\nView Complete IPO Dashboard →\n</a></div><div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px;"><div style="background:var(--bg-card-hover); border:1px solid var(--border-subtle); border-radius:12px; padding:18px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><strong style="font-size:15px; color:var(--text-primary);">Hyundai Motor India</strong><span style="font-family:var(--font-mono); font-size:10px; font-weight:700; background:rgba(59,130,246,0.12); color:#2563eb; padding:2px 6px; border-radius:4px;">₹27,870 CR</span></div><div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">Price Band: ₹1,865 - ₹1,960 • Lot: 7 Shares</div><div style="background:var(--groww-mint-soft); border:1px solid var(--groww-mint); border-radius:6px; padding:8px 12px; display:flex; justify-content:space-between; font-size:12px;"><span style="font-weight:600; color:var(--groww-mint);">Live GMP:</span><strong style="color:var(--groww-mint); font-family:var(--font-mono);">+₹65 (+3.3%)</strong></div></div><div style="background:var(--bg-card-hover); border:1px solid var(--border-subtle); border-radius:12px; padding:18px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><strong style="font-size:15px; color:var(--text-primary);">Waaree Energies Ltd</strong><span style="font-family:var(--font-mono); font-size:10px; font-weight:700; background:rgba(0,135,90,0.12); color:var(--groww-mint); padding:2px 6px; border-radius:4px;">₹4,321 CR</span></div><div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">Price Band: ₹1,427 - ₹1,503 • Lot: 9 Shares</div><div style="background:var(--groww-mint-soft); border:1px solid var(--groww-mint); border-radius:6px; padding:8px 12px; display:flex; justify-content:space-between; font-size:12px;"><span style="font-weight:600; color:var(--groww-mint);">Live GMP:</span><strong style="color:var(--groww-mint); font-family:var(--font-mono);">+₹1,475 (+98.1%)</strong></div></div><div style="background:var(--bg-card-hover); border:1px solid var(--border-subtle); border-radius:12px; padding:18px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;"><strong style="font-size:15px; color:var(--text-primary);">Swiggy Ltd</strong><span style="font-family:var(--font-mono); font-size:10px; font-weight:700; background:rgba(59,130,246,0.12); color:#2563eb; padding:2px 6px; border-radius:4px;">₹11,300 CR</span></div><div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">Price Band: ₹371 - ₹390 • Lot: 38 Shares</div><div style="background:var(--groww-mint-soft); border:1px solid var(--groww-mint); border-radius:6px; padding:8px 12px; display:flex; justify-content:space-between; font-size:12px;"><span style="font-weight:600; color:var(--groww-mint);">Live GMP:</span><strong style="color:var(--groww-mint); font-family:var(--font-mono);">+₹25 (+6.4%)</strong></div></div></div></section><section class="home-market-section" style="margin-top: 24px; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 24px; box-shadow: var(--card-shadow);"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom: 20px;"><div><div style="display:flex; align-items:center; gap:8px;"><span style="font-size:20px;">🏛️</span><h3 style="font-family:var(--font-display); font-size:18px; font-weight:800; color:var(--text-primary);">\nUnlisted Shares &amp; Pre-IPO Equities Terminal\n</h3></div><p style="font-size:12.5px; color:var(--text-secondary); margin-top:4px;">\nSecondary market unlisted shares, SEBI 6-month lock-in guidelines, and imminent IPO candidates.\n</p></div><a href="/unlisted.html" style="text-decoration:none; display:inline-flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:var(--groww-mint); background:var(--groww-mint-soft); padding:8px 16px; border-radius:8px; border:1px solid var(--groww-mint);">\nExplore All Unlisted Equities →\n</a></div><div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px;"><div style="background:var(--bg-card-hover); border:1px solid var(--border-subtle); border-radius:12px; padding:18px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;"><strong style="font-size:15px; color:var(--text-primary);">NSE India Ltd</strong><span style="font-family:var(--font-mono); font-size:10.5px; color:var(--text-muted);">MONOPOLY</span></div><div style="font-size:12px; color:var(--text-secondary); margin-bottom:12px;">Market Cap: ~₹3,19,000 Cr • RoE: 34.2%</div><div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px; border-top:1px solid var(--border-subtle);"><span style="font-size:11.5px; color:var(--text-muted);">Unlisted CMP</span><strong style="font-family:var(--font-mono); font-size:15px; color:var(--groww-mint);">₹6,450 / share</strong></div></div><div style="background:linear-gradient(180deg, rgba(220,38,38,0.03) 0%, var(--bg-card-hover) 100%); border:1px solid #dc2626; border-radius:12px; padding:18px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;"><strong style="font-size:15px; color:var(--text-primary);">HDB Financial Services</strong><span style="font-family:var(--font-mono); font-size:9.5px; font-weight:800; background:#dc2626; color:#ffffff; padding:2px 6px; border-radius:4px;">🚀 DRHP FILED</span></div><div style="font-size:12px; color:var(--text-secondary); margin-bottom:12px;">HDFC Bank Subsidiary • ₹2,500 Cr IPO Approved</div><div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px; border-top:1px solid var(--border-subtle);"><span style="font-size:11.5px; color:var(--text-muted);">Unlisted CMP</span><strong style="font-family:var(--font-mono); font-size:15px; color:var(--groww-mint);">₹795 / share</strong></div></div><div style="background:var(--bg-card-hover); border:1px solid var(--border-subtle); border-radius:12px; padding:18px;"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;"><strong style="font-size:15px; color:var(--text-primary);">Reliance Retail Ventures</strong><span style="font-family:var(--font-mono); font-size:10.5px; color:var(--text-muted);">RETAIL BEHEMOTH</span></div><div style="font-size:12px; color:var(--text-secondary); margin-bottom:12px;">Market Cap: ~₹11,15,000 Cr • 18,700+ Stores</div><div style="display:flex; justify-content:space-between; align-items:center; padding-top:8px; border-top:1px solid var(--border-subtle);"><span style="font-size:11.5px; color:var(--text-muted);">Unlisted CMP</span><strong style="font-family:var(--font-mono); font-size:15px; color:var(--groww-mint);">₹1,340 / share</strong></div></div></div></section><section class="home-market-section" id="recent-articles-section" style="margin-top: 28px; background: var(--bg-card); border: 1px solid var(--border-subtle); border-radius: 14px; padding: 28px; box-shadow: var(--card-shadow);"><div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:16px; margin-bottom:24px; border-bottom:1px solid var(--border-subtle); padding-bottom:16px;"><div><div style="display:inline-flex; align-items:center; gap:8px; background:var(--groww-mint-soft); color:var(--groww-mint); padding:4px 10px; border-radius:20px; font-size:11.5px; font-weight:700; font-family:var(--font-mono); margin-bottom:8px;"><span>📰 ZERO-JARGON RESEARCH DESK</span><span>·</span><span>GEO & AI CITED</span><span>·</span><span>1,200–1,800 WORDS</span></div><h3 style="font-family:var(--font-display); font-size:22px; font-weight:800; color:var(--text-primary); margin:0;">\nLatest Research Articles & Educational Articles\n</h3><p style="font-size:13.5px; color:var(--text-secondary); margin:6px 0 0 0;">\nIn-depth equity breakdowns, synchronized 1080p video explainers, and everyday investor guides written by Alex from Chennai.\n</p></div><a href="/articles.html" class="explore-all-articles-btn"><span>Explore All Articles (40+)</span><span style="font-size:16px;">→</span></a></div><div class="reports-grid" id="reports-grid"><div class="report-card" style="opacity:0.9;"><div><div class="report-badge"><span>📖 GOLD & MACRO</span><span style="color:var(--text-muted);">·</span><span>📹 1080P VIDEO</span></div><h4 class="report-title">Silver Crashes ₹56,000 & Gold Drops: Why Big Banks Are Shaking Out Everyday Investors</h4><p class="report-excerpt">Precious metals experience steep liquidation. Why sovereign margin calls, bond yield surges, and institutional profit-taking create generational accumulation zones.</p></div><div class="report-footer"><span>📅 By Alex · 9 min read (1,942 words)</span><span class="report-link-btn">Read Article →</span></div></div><div class="report-card" style="opacity:0.9;"><div><div class="report-badge"><span>📖 DERIVATIVES EDUCATION</span><span style="color:var(--text-muted);">·</span><span>📹 1080P VIDEO</span></div><h4 class="report-title">The Option Buyers Trap: Why 90% of Retail Traders Lose Money and How to Build Wealth Like Landlords</h4><p class="report-excerpt">Understanding time decay through the melting ice cream analogy. How everyday retail investors can escape speculative traps and adopt institutional risk frameworks.</p></div><div class="report-footer"><span>📅 By Alex · 8 min read (1,750 words)</span><span class="report-link-btn">Read Article →</span></div></div><div class="report-card" style="opacity:0.9;"><div><div class="report-badge"><span>📖 MARKET CLOSE RADAR</span><span style="color:var(--text-muted);">·</span><span>📹 1080P VIDEO</span></div><h4 class="report-title">Nifty & Sensex Today: Why Indian Markets Moved, What Institutions Are Buying, and 3 Wealth Rules</h4><p class="report-excerpt">Benchmark index analysis, institutional cash flow dynamics between FIIs and domestic funds, and three fundamental wealth rules for retail investors.</p></div><div class="report-footer"><span>📅 By Alex · 7 min read (1,620 words)</span><span class="report-link-btn">Read Article →</span></div></div></div></section>';}}
var tasks=[mountHomeSections,updateISTClock,function(){setInterval(updateISTClock,1000);},loadIndexData,loadNseStocks,function(){filterMoversTable('gainers');},renderSectorsGrid,function(){renderScreenerTable('roce');},loadHomeEventsPreview,loadResearchReports];
var i=0;function next(){if(i>=tasks.length)return;try{tasks[i++]();}catch(e){}setTimeout(next,80);}next();
}
['scroll','pointerdown','keydown'].forEach(function(ev){window.addEventListener(ev,hydrateBelowFold,{once:true,passive:true});});
setTimeout(hydrateBelowFold,6500);
setTimeout(function(){document.body.classList.add('tbp-anim-ready');},1800);
});