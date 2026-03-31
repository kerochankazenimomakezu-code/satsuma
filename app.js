const STORAGE_KEY = 'rakuten_trade_100m_data';

// Recommendations Data
const RECOMMENDATIONS = [
    {
        id: 'sp500',
        name: 'eMAXIS Slim 米国株式 (S&P500)',
        type: '国内投資信託',
        cagr: 0.09, // 9%
        feeType: 'domestic_fund',
        basis: '米国の主要500社に分散投資。過去数十年にわたり平均年利7〜10%の安定した成長を続けており、長期投資の王道です。信託報酬も極めて低く初心者向け。',
        feeDesc: '買付手数料 0円'
    },
    {
        id: 'ndxq',
        name: 'eMAXIS Slim NASDAQ100インデックス',
        type: '国内投資信託',
        cagr: 0.14, // 14%
        feeType: 'domestic_fund',
        basis: 'ハイテク企業中心のNASDAQ100に連動。S&P500よりボラティリティ（変動）が激しいものの、AIやIT革命を牽引する企業への集中投資により長期的なハイリターンが期待できます。',
        feeDesc: '買付手数料 0円'
    },
    {
        id: 'fang',
        name: 'iFreeNEXT FANG+インデックス',
        type: '国内投資信託',
        cagr: 0.20, // 20%
        feeType: 'domestic_fund',
        basis: '米国の巨大IT企業（マグニフィセント・セブン＋α）の10社に均等投資。少数の最強銘柄に集中するため値動きは激しいですが、爆発的な成長力があります。100M狙いのブースターとして人気。',
        feeDesc: '買付手数料 0円'
    },
    {
        id: 'vti',
        name: 'Vanguard Total Stock Market (VTI)',
        type: '米国ETF',
        cagr: 0.085, // 8.5%
        feeType: 'us_stock_free', // 楽天証券は一部ETF買付無料
        basis: '米国市場の上場企業ほぼすべて（約4000社）に投資。S&P500よりもさらに広範な分散が効いており、中小型株の成長も取り込めます。（※楽天証券では現在VTI等主要ETFの買付手数料が無料です）',
        feeDesc: '買付手数料 無料 (楽天ETF無料プログラム)'
    },
    {
        id: 'nvda',
        name: 'NVIDIA (エヌビディア)',
        type: '米国個別株',
        cagr: 0.35, // 35% (ハイリスク設定)
        feeType: 'us_stock',
        basis: 'AI半導体で市場を独占中。驚異的な決算を出し続けており短期的にも大きな値幅が狙えますが、個別株特有の暴落リスクも伴うため、全体の10%〜20%程度のスパイスとしての投資を推奨します。',
        feeDesc: '取引手数料 0.495% (最大22米ドル)'
    },
    {
        id: 'jpy_highdiv',
        name: '三菱UFJフィナンシャルG',
        type: '国内個別株 (高配当)',
        cagr: 0.07, // 7%
        feeType: 'domestic_stock',
        basis: '日本のメガバンク。安定した業績と高い配当利回りが魅力。楽天証券のゼロコースなら国内株の手数料が無料。長期増配を狙いながら、下落相場でのクッション役になります。',
        feeDesc: '取引手数料 0円 (ゼロコース適用)'
    }
];

// Default State
let appData = {
    settings: {
        startDate: new Date().toISOString().split('T')[0],
        initialCapital: 1000000,
        targetCapital: 100000000,
        years: 10
    },
    history: [] // { date: 'YYYY-MM-DD', value: number }
};

let growthChartInstance = null;
let currentSelectedStock = null;

// Formatter
const formatCurrency = (num) => new Intl.NumberFormat('ja-JP').format(num);
const formatPercent = (num) => (num * 100).toFixed(2) + '%';

// === Initialization ===
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initNavigation();
    initSettingsView();
    initAssetUpdateView();
    initCalculatorView();
    initRecommendationsView();
    updateDashboard();
    
    // Set current date in topbar
    const today = new Date();
    document.getElementById('current-date').textContent = `${today.getFullYear()}/${String(today.getMonth()+1).padStart(2,'0')}/${String(today.getDate()).padStart(2,'0')}`;
    document.getElementById('update-asset-date').value = today.toISOString().split('T')[0];
});

// === Data Management ===
function loadData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            appData = JSON.parse(saved);
        } catch (e) {
            console.error('Failed to parse saved data', e);
        }
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    showToast('正常に保存されました');
}

function resetAllData() {
    if (confirm('本当にすべてのデータを削除しますか？この操作は元に戻せません。')) {
        localStorage.removeItem(STORAGE_KEY);
        location.reload();
    }
}

// === Navigation ===
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');
    const pageTitle = document.getElementById('page-title');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Update active state on nav
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');

            // Show target view
            const targetId = item.getAttribute('data-target');
            views.forEach(v => {
                v.classList.remove('active');
                if (v.id === targetId) {
                    v.classList.add('active');
                }
            });

            // Update title
            pageTitle.textContent = item.textContent.replace(/[^\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uF900-\uFAFF\w\s-]/g, '').trim();

            // Refresh specific view if needed
            if (targetId === 'dashboard') {
                updateDashboard();
            } else if (targetId === 'settings') {
                populateSettingsForm();
            } else if (targetId === 'calculator') {
                const currentAsset = getCurrentAsset();
                document.getElementById('calc-total-asset').value = currentAsset;
                calculatePosition();
            } else if (targetId === 'recommendations') {
                // Initial render of recommendations if needed
            }
        });
    });
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// === Math Logic ===
function getRequiredReturns() {
    const { initialCapital, targetCapital, years } = appData.settings;
    if (initialCapital <= 0 || targetCapital <= 0 || years <= 0) return { annual: 0, monthly: 0 };
    
    // Annual return: (Target / Initial) ^ (1 / Years) - 1
    const annualReturn = Math.pow(targetCapital / initialCapital, 1 / years) - 1;
    // Monthly return: (1 + Annual)^(1/12) - 1
    const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
    
    return { annual: annualReturn, monthly: monthlyReturn };
}

function getCurrentAsset() {
    if (appData.history.length === 0) return appData.settings.initialCapital;
    // Sort by date descending and get the first
    const sorted = [...appData.history].sort((a, b) => new Date(b.date) - new Date(a.date));
    return sorted[0].value;
}

function getTargetAssetOnDate(targetDateStr) {
    const start = new Date(appData.settings.startDate);
    const target = new Date(targetDateStr);
    
    // Diff in months
    let monthsDiff = (target.getFullYear() - start.getFullYear()) * 12 + (target.getMonth() - start.getMonth());
    if (target.getDate() < start.getDate()) monthsDiff--;
    if (monthsDiff < 0) monthsDiff = 0;
    
    const { monthly } = getRequiredReturns();
    return appData.settings.initialCapital * Math.pow(1 + monthly, monthsDiff);
}

// === Dashboard Update ===
function updateDashboard() {
    const returns = getRequiredReturns();
    const currentAsset = getCurrentAsset();
    const { initialCapital, targetCapital, startDate, years } = appData.settings;
    
    // Target Date
    const start = new Date(startDate);
    const endDate = new Date(start);
    endDate.setFullYear(start.getFullYear() + Number(years));
    document.getElementById('dash-target-date').textContent = `${endDate.getFullYear()}年${endDate.getMonth()+1}月`;
    
    // Progress
    document.getElementById('dash-current-asset').innerHTML = `${formatCurrency(currentAsset)}<span class="currency">円</span>`;
    const progress = (currentAsset / targetCapital) * 100;
    document.getElementById('dash-progress').textContent = `${progress.toFixed(2)}%`;
    
    // Month Milestone
    const todayStr = new Date().toISOString().split('T')[0];
    const targetThisMonth = getTargetAssetOnDate(todayStr); // Approx target for exactly today (by full months passed)
    
    // Calculate precise target for today by fractional days maybe? Or just use monthly bucket.
    // Let's use simple fractional month for smoothness
    const daysPassed = (new Date() - start) / (1000 * 60 * 60 * 24);
    const exactTargetToday = initialCapital * Math.pow(1 + returns.annual, daysPassed / 365.25);
    
    document.getElementById('dash-month-target').innerHTML = `${formatCurrency(Math.floor(exactTargetToday))}<span class="currency">円</span>`;
    document.getElementById('dash-req-monthly-return').textContent = formatPercent(returns.monthly);
    
    // Difference
    const diff = currentAsset - exactTargetToday;
    const diffEl = document.getElementById('dash-month-diff');
    diffEl.innerHTML = `${diff > 0 ? '+' : ''}${formatCurrency(Math.floor(diff))}<span class="currency">円</span>`;
    diffEl.className = `card-value ${diff >= 0 ? 'highlight-green' : 'highlight-red-text'}`;
    
    updateHistoryList();
    renderChart();
}

// === Chart Rendering ===
function renderChart() {
    const ctx = document.getElementById('growthChart').getContext('2d');
    
    const { initialCapital, targetCapital, startDate, years } = appData.settings;
    const start = new Date(startDate);
    const returns = getRequiredReturns();
    
    // Generation of X axis (Months)
    const labels = [];
    const targetData = [];
    const actualData = [];
    
    // We plot points every 3 months for 10 years = ~40 points
    const totalMonths = years * 12;
    const step = 3; 
    
    // Map history for quick lookup by YYYY-MM
    const historyMap = {};
    appData.history.forEach(h => {
        const d = new Date(h.date);
        const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        // Keep latest value per month
        if (!historyMap[key] || new Date(h.date) > new Date(historyMap[key].fullDate)) {
            historyMap[key] = { val: h.value, fullDate: h.date };
        }
    });

    let currentActualValue = initialCapital;
    let actualCrossedToday = false;
    const today = new Date();

    for (let m = 0; m <= totalMonths; m += step) {
        const currentDate = new Date(start);
        currentDate.setMonth(start.getMonth() + m);
        
        labels.push(`${currentDate.getFullYear()}/${currentDate.getMonth()+1}`);
        
        // Target Curve Point
        const targetVal = initialCapital * Math.pow(1 + returns.monthly, m);
        targetData.push(targetVal);
        
        // Actual Curve Point
        if (currentDate <= today || m === 0) {
            // Find if we have real history near this date
            // Simple way: just find latest history before or on this date
            const relevantHist = [...appData.history].filter(h => new Date(h.date) <= currentDate).sort((a,b) => new Date(b.date) - new Date(a.date));
            if (relevantHist.length > 0) {
                actualData.push(relevantHist[0].value);
            } else {
                actualData.push(initialCapital); // Before any history
            }
        } else {
            actualData.push(null); // Future
        }
    }

    if (growthChartInstance) {
        growthChartInstance.destroy();
    }

    Chart.defaults.color = '#94A3B8';
    Chart.defaults.font.family = 'Inter';

    growthChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '目標資産額',
                    data: targetData,
                    borderColor: 'rgba(148, 163, 184, 0.3)',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    tension: 0.4
                },
                {
                    label: '実績（現在資産）',
                    data: actualData,
                    borderColor: '#00D2FF',
                    backgroundColor: 'rgba(0, 210, 255, 0.1)',
                    borderWidth: 3,
                    pointBackgroundColor: '#0A0E17',
                    pointBorderColor: '#00D2FF',
                    pointBorderWidth: 2,
                    pointRadius: 3,
                    pointHoverRadius: 6,
                    fill: true,
                    tension: 0.2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(10, 14, 23, 0.9)',
                    titleColor: '#fff',
                    bodyColor: '#00D2FF',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: function(context) {
                            return ` ${formatCurrency(context.parsed.y)} 円`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    type: 'logarithmic',
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: {
                        callback: function(value) {
                            if (value === 1000000) return '100万';
                            if (value === 5000000) return '500万';
                            if (value === 10000000) return '1,000万';
                            if (value === 50000000) return '5,000万';
                            if (value === 100000000) return '1億';
                            return '';
                        }
                    }
                },
                x: {
                    grid: { display: false },
                    ticks: { maxTicksLimit: 10 }
                }
            }
        }
    });
}

// === Asset History Update ===
function initAssetUpdateView() {
    document.getElementById('btn-update-asset').addEventListener('click', () => {
        const date = document.getElementById('update-asset-date').value;
        const value = parseInt(document.getElementById('update-asset-value').value);
        
        if (!date || isNaN(value) || value <= 0) {
            alert('正しい日付と金額を入力してください。');
            return;
        }

        // Add or update
        const existingIndex = appData.history.findIndex(h => h.date === date);
        if (existingIndex >= 0) {
            appData.history[existingIndex].value = value;
        } else {
            appData.history.push({ date, value });
        }
        
        saveData();
        updateDashboard();
        
        document.getElementById('update-asset-value').value = '';
    });
}

function updateHistoryList() {
    const listEl = document.getElementById('asset-history-list');
    listEl.innerHTML = '';
    
    if (appData.history.length === 0) {
        listEl.innerHTML = '<li class="empty-state">データがありません</li>';
        return;
    }

    const sorted = [...appData.history].sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = sorted.slice(0, 5);
    
    recent.forEach((item, index) => {
        const li = document.createElement('li');
        
        const dateSpan = document.createElement('span');
        dateSpan.className = 'h-date';
        dateSpan.textContent = item.date;
        
        const infoDiv = document.createElement('div');
        infoDiv.style.textAlign = 'right';
        
        const valSpan = document.createElement('div');
        valSpan.className = 'h-val';
        valSpan.textContent = `${formatCurrency(item.value)} 円`;
        
        let diffHtml = '';
        if (index < sorted.length - 1) { // Compare to previous entry (which is next in sorted array)
            const prevItem = sorted[index + 1];
            const diff = item.value - prevItem.value;
            const diffClass = diff >= 0 ? 'positive' : 'negative';
            const sign = diff > 0 ? '+' : '';
            diffHtml = `<div class="h-diff ${diffClass}" style="font-size:12px">${sign}${formatCurrency(diff)} 円</div>`;
        }
        
        infoDiv.appendChild(valSpan);
        if (diffHtml) infoDiv.insertAdjacentHTML('beforeend', diffHtml);
        
        li.appendChild(dateSpan);
        li.appendChild(infoDiv);
        listEl.appendChild(li);
    });
}

// === Calculator ===
function initCalculatorView() {
    const calcInputs = ['calc-total-asset', 'calc-risk-percent', 'calc-entry-price', 'calc-stop-price'];
    
    // Auto calculate on input change
    calcInputs.forEach(id => {
        document.getElementById(id).addEventListener('input', calculatePosition);
    });
    
    document.getElementById('btn-calculate').addEventListener('click', calculatePosition);
}

function calculatePosition() {
    const totalAsset = parseFloat(document.getElementById('calc-total-asset').value) || 0;
    const riskPercent = parseFloat(document.getElementById('calc-risk-percent').value) || 0;
    const entryPrice = parseFloat(document.getElementById('calc-entry-price').value) || 0;
    const stopPrice = parseFloat(document.getElementById('calc-stop-price').value) || 0;
    
    const maxLossAmount = totalAsset * (riskPercent / 100);
    document.getElementById('calc-risk-amount').textContent = `${formatCurrency(Math.floor(maxLossAmount))}円`;
    
    const sharesEl = document.getElementById('res-shares');
    const exposureEl = document.getElementById('res-exposure');
    const exposurePercentEl = document.getElementById('res-exposure-percent');
    const lossPerShareEl = document.getElementById('res-loss-per-share');
    const resMaxLossEl = document.getElementById('res-max-loss');
    const warningEl = document.getElementById('calc-warning');
    
    if (!totalAsset || !entryPrice || !stopPrice) {
        sharesEl.innerHTML = '0 <span class="unit">株</span>';
        exposureEl.textContent = '0 円';
        lossPerShareEl.textContent = '0 円';
        resMaxLossEl.textContent = '-0 円';
        return;
    }
    
    const lossPerShare = entryPrice - stopPrice;
    
    if (lossPerShare <= 0) {
        warningEl.style.display = 'block';
        warningEl.textContent = '⚠️ 損切り価格がエントリー価格と同じか高く設定されています（空売りは現在未対応です）';
        return;
    }
    
    // Calculate shares. (In Japan, stocks are usually traded in units of 100, but let's calculate exact first or suggest nearest 100 if > 100)
    let shares = Math.floor(maxLossAmount / lossPerShare);
    
    // Check if we can afford this many shares with cash
    const exposure = shares * entryPrice;
    if (exposure > totalAsset) {
        // Limited by cash, not risk (unless using margin)
        shares = Math.floor(totalAsset / entryPrice);
        warningEl.style.display = 'block';
        warningEl.textContent = '⚠️ 資金不足のため、リスク上限ではなくフルレバレッジ（現物全力）基準での株数になります。信用取引の場合は入力資金を調整してください。';
    } else {
        warningEl.style.display = 'none';
    }
    
    const finalExposure = shares * entryPrice;
    const finalMaxLoss = shares * lossPerShare;
    const exposurePercent = (finalExposure / totalAsset) * 100;
    
    sharesEl.innerHTML = `${formatCurrency(shares)} <span class="unit">株</span>`;
    exposureEl.textContent = `${formatCurrency(finalExposure)} 円`;
    exposurePercentEl.textContent = `${exposurePercent.toFixed(1)}%`;
    lossPerShareEl.textContent = `${formatCurrency(lossPerShare)} 円`;
    resMaxLossEl.textContent = `-${formatCurrency(finalMaxLoss)} 円`;
    
    // In Japan stocks are 100 unit. Provide a hint if not multiple of 100.
    if (shares >= 100 && shares % 100 !== 0) {
        const roundDown = Math.floor(shares / 100) * 100;
        warningEl.style.display = 'block';
        warningEl.innerHTML = `✅ 単元株(100株)単位の取引の場合、<strong>${formatCurrency(roundDown)}株</strong> の購入を推奨します。`;
    }
}

// === Settings ===
function initSettingsView() {
    document.getElementById('btn-save-settings').addEventListener('click', () => {
        appData.settings.startDate = document.getElementById('set-start-date').value;
        appData.settings.initialCapital = parseInt(document.getElementById('set-initial-capital').value) || 1000000;
        
        saveData();
        updateDashboard();
        populateSettingsForm(); // refresh calculated returns
    });

    document.getElementById('set-initial-capital').addEventListener('input', updateSettingsReturnsLive);

    document.getElementById('btn-reset-all').addEventListener('click', resetAllData);
    
    document.getElementById('btn-dev-mockup').addEventListener('click', () => {
        // Generating some nice dummy data
        const start = new Date(appData.settings.startDate);
        appData.history = [];
        let val = appData.settings.initialCapital;
        for(let i=1; i<=12; i++) {
            start.setMonth(start.getMonth() + 1);
            val = val * (1 + (Math.random() * 0.1 - 0.02)); // Random monthly return between -2% to +8%
            appData.history.push({
                date: start.toISOString().split('T')[0],
                value: Math.floor(val)
            });
        }
        saveData();
        updateDashboard();
        showToast('テストデータを生成しました');
    });

    populateSettingsForm();
}

function populateSettingsForm() {
    document.getElementById('set-start-date').value = appData.settings.startDate;
    document.getElementById('set-initial-capital').value = appData.settings.initialCapital;
    document.getElementById('set-target-capital').value = appData.settings.targetCapital;
    document.getElementById('set-years').value = appData.settings.years;
    
    updateSettingsReturnsLive();
}

function updateSettingsReturnsLive() {
    const initial = parseFloat(document.getElementById('set-initial-capital').value) || 0;
    const target = parseFloat(document.getElementById('set-target-capital').value) || 0;
    const years = parseFloat(document.getElementById('set-years').value) || 0;
    
    if (initial > 0 && target > 0 && years > 0) {
        const annualReturn = Math.pow(target / initial, 1 / years) - 1;
        const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
        
        document.getElementById('set-req-yearly').textContent = formatPercent(annualReturn);
        document.getElementById('set-req-monthly').textContent = formatPercent(monthlyReturn);
    }
}

// === Recommendations Simulator ===
function initRecommendationsView() {
    renderRecommendations();
    
    document.getElementById('btn-run-sim').addEventListener('click', runSimulation);
    
    ['sim-amount', 'sim-months', 'sim-tax-type'].forEach(id => {
        document.getElementById(id).addEventListener('input', runSimulation);
        document.getElementById(id).addEventListener('change', runSimulation);
    });
}

function renderRecommendations() {
    const listEl = document.getElementById('stock-list');
    listEl.innerHTML = '';
    
    RECOMMENDATIONS.forEach((stock, idx) => {
        const itemEl = document.createElement('div');
        itemEl.className = 'stock-item';
        itemEl.dataset.id = stock.id;
        
        itemEl.innerHTML = `
            <div class="stock-header">
                <span class="stock-name">${stock.name}</span>
                <span class="stock-cagr">想定年利 ${formatPercent(stock.cagr)}</span>
            </div>
            <div class="stock-type">${stock.type}</div>
            <div class="stock-desc">${stock.basis}</div>
        `;
        
        itemEl.addEventListener('click', () => {
            // Remove active from all
            document.querySelectorAll('.stock-item').forEach(el => el.classList.remove('active'));
            itemEl.classList.add('active');
            
            selectStock(stock);
        });
        
        listEl.appendChild(itemEl);
        
        // Auto-select first
        if (idx === 0) itemEl.click();
    });
}

function selectStock(stock) {
    currentSelectedStock = stock;
    
    const infoEl = document.getElementById('sim-stock-info');
    infoEl.innerHTML = `
        <div style="font-size:16px; font-weight:700; color:var(--text-primary); margin-bottom: 4px;">選択中: ${stock.name}</div>
        <div style="font-size:13px; color:var(--text-secondary); margin-bottom: 8px;">想定年間成長率 (CAGR): <strong class="highlight-green-text">${formatPercent(stock.cagr)}</strong></div>
        <div style="font-size:12px; color:var(--accent-blue); padding: 6px 10px; background:var(--accent-blue-dim); border-radius:4px; display:inline-block;">
            手数料特性: ${stock.feeDesc}
        </div>
    `;
    
    document.getElementById('sim-form').style.display = 'block';
    
    runSimulation();
}

function runSimulation() {
    if (!currentSelectedStock) return;
    
    const amount = parseFloat(document.getElementById('sim-amount').value) || 0;
    const months = parseInt(document.getElementById('sim-months').value) || 0;
    const taxType = document.getElementById('sim-tax-type').value;
    
    const resultsBox = document.getElementById('sim-results');
    
    if (amount <= 0 || months <= 0) {
        resultsBox.style.display = 'none';
        return;
    }
    
    resultsBox.style.display = 'block';
    
    // Calculate compound interest
    // Monthly rate = (1 + annual)^(1/12) - 1
    const monthlyRate = Math.pow(1 + currentSelectedStock.cagr, 1 / 12) - 1;
    const futureValue = amount * Math.pow(1 + monthlyRate, months);
    const grossProfit = futureValue - amount;
    
    // Fee Calculation (Rakuten Securities spec approx)
    let fee = 0;
    const { feeType } = currentSelectedStock;
    
    if (feeType === 'us_stock') {
        // Buy fee: 0.495% max 22 USD. Let's assume 1 USD = 150 JPY -> 3300 JPY approx max
        const maxFeeJpy = 3300;
        let buyFee = amount * 0.00495;
        if (buyFee > maxFeeJpy) buyFee = maxFeeJpy;
        
        let sellFee = futureValue * 0.00495;
        if (sellFee > maxFeeJpy) sellFee = maxFeeJpy;
        
        fee = buyFee + sellFee;
    } else if (feeType === 'us_stock_free' || feeType === 'domestic_stock' || feeType === 'domestic_fund') {
        fee = 0;
    }
    
    // Tax Calculation
    const taxRate = taxType === 'taxable' ? 0.20315 : 0;
    let taxableProfit = grossProfit - fee;
    if (taxableProfit < 0) taxableProfit = 0;
    
    const tax = taxableProfit * taxRate;
    const netProfit = grossProfit - fee - tax;
    
    // Update UI
    document.getElementById('res-sim-future').textContent = `${formatCurrency(Math.floor(futureValue))} 円`;
    document.getElementById('res-sim-gross').textContent = `+${formatCurrency(Math.floor(grossProfit))} 円`;
    document.getElementById('res-sim-fee').textContent = `-${formatCurrency(Math.floor(fee))} 円`;
    document.getElementById('res-sim-tax').textContent = `-${formatCurrency(Math.floor(tax))} 円`;
    document.getElementById('res-sim-net').innerHTML = `+${formatCurrency(Math.floor(netProfit))} <span class="unit">円</span>`;
}
