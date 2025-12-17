// ===== FRAUD DETECTION MOBILE - MAIN SCRIPT =====

// API Configuration
const API_BASE_URL = 'https://teknik-pengembangan-backend.onrender.com';
const API_ENDPOINTS = {
    detect: '/api/prediction',
    history: '/api/history',
    stats: '/api/stats'
};

// Location mapping
const LOCATION_MAPPING = {
    "jakarta": "New York",
    "bandung": "Chicago", 
    "surabaya": "Los Angeles",
    "bali": "Hawaii",
    "singapore": "San Jose",
    "kualalumpur": "Houston",
    "bangkok": "Phoenix",
    "tokyo": "San Francisco",
    "newyork": "New York",
    "london": "New York",
    "sydney": "Los Angeles",
    "other": "Texas"
};

// Currency conversion
const RUPIAH_TO_USD = 0.000064;

// DOM Elements
const pages = {
    detect: document.getElementById('detectPage'),
    history: document.getElementById('historyPage'),
    stats: document.getElementById('statsPage'),
    info: document.getElementById('infoPage')
};

const navItems = document.querySelectorAll('.nav-item');
const themeToggle = document.getElementById('themeToggle');
const amountSlider = document.getElementById('amount');
const amountValue = document.getElementById('amountValue');
const locationSelect = document.getElementById('location');
const transactionTypeSelect = document.getElementById('transaction-type');
const timeSelect = document.getElementById('time');
const detectBtn = document.getElementById('detectBtn');
const quickSafeBtn = document.getElementById('quickSafe');
const quickSuspiciousBtn = document.getElementById('quickSuspicious');
const resultSection = document.getElementById('resultSection');
const statusIcon = document.getElementById('statusIcon');
const statusText = document.getElementById('statusText');
const statusDetails = document.getElementById('statusDetails');
const confidenceValue = document.getElementById('confidenceValue');
const meterFill = document.getElementById('meterFill');
const riskList = document.getElementById('riskList');
const recommendationText = document.getElementById('recommendationText');
const historyContainer = document.getElementById('historyContainer');
const noHistory = document.getElementById('noHistory');
const filterChips = document.querySelectorAll('.filter-chip');
const exportBtn = document.getElementById('exportBtn');
const safeCountElement = document.getElementById('safeCount');
const suspiciousCountElement = document.getElementById('suspiciousCount');
const fraudCountElement = document.getElementById('fraudCount');
const totalCountElement = document.getElementById('totalCount');
const toast = document.getElementById('toast');
const toastIcon = document.getElementById('toastIcon');
const toastMessage = document.getElementById('toastMessage');
const loadingOverlay = document.getElementById('loadingOverlay');

// Statistics
const detectionStats = {
    safe: 0,
    suspicious: 0,
    fraud: 0,
    total: 0
};

// User preferences
let userPreferences = {
    homeLocation: "jakarta",
    theme: "dark"
};

// ===== INITIALIZATION =====
function initApp() {
    loadUserPreferences();
    initEventListeners();
    updateAmountDisplay();
    updateStatsDisplay();
    checkAPIConnection();
    
    // Show welcome toast
    setTimeout(() => {
        showToast('Selamat datang di FraudShield Mobile!', 'success');
    }, 500);
}

// Check API connection
async function checkAPIConnection() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/stats`);
        if (response.ok) {
            console.log('✅ Backend connected');
        } else {
            console.warn('⚠️ Using local mode');
        }
    } catch (error) {
        console.warn('⚠️ Backend not available');
    }
}

// Load user preferences
function loadUserPreferences() {
    const savedPrefs = localStorage.getItem('fraudShieldMobilePrefs');
    if (savedPrefs) {
        userPreferences = JSON.parse(savedPrefs);
        
        if (userPreferences.theme === "light") {
            document.body.classList.add('light-theme');
            themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        }
        
        const homeLocationOption = document.querySelector(`#location option[value="${userPreferences.homeLocation}"]`);
        if (homeLocationOption) {
            homeLocationOption.selected = true;
        }
    }
}

// Save user preferences
function saveUserPreferences() {
    localStorage.setItem('fraudShieldMobilePrefs', JSON.stringify(userPreferences));
}

// ===== EVENT LISTENERS =====
function initEventListeners() {
    // Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => handleNavigation(item));
    });
    
    // Theme toggle
    themeToggle.addEventListener('click', toggleTheme);
    
    // Amount slider
    amountSlider.addEventListener('input', updateAmountDisplay);
    
    // Detect button
    detectBtn.addEventListener('click', analyzeTransaction);
    
    // Quick action buttons
    quickSafeBtn.addEventListener('click', () => setQuickTransaction('safe'));
    quickSuspiciousBtn.addEventListener('click', () => setQuickTransaction('suspicious'));
    
    // Filter chips
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => filterHistory(chip));
    });
    
    // Export button
    exportBtn.addEventListener('click', exportHistory);
}

// Handle navigation
function handleNavigation(item) {
    const page = item.dataset.page;
    
    // Update active nav item
    navItems.forEach(nav => nav.classList.remove('active'));
    item.classList.add('active');
    
    // Show selected page
    Object.keys(pages).forEach(key => {
        pages[key].classList.remove('active');
    });
    pages[page].classList.add('active');
}

// Toggle theme
function toggleTheme() {
    document.body.classList.toggle('light-theme');
    
    if (document.body.classList.contains('light-theme')) {
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        userPreferences.theme = "light";
        showToast('Mode terang diaktifkan', 'success');
    } else {
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        userPreferences.theme = "dark";
        showToast('Mode gelap diaktifkan', 'success');
    }
    
    saveUserPreferences();
}

// Update amount display
function updateAmountDisplay() {
    const amount = parseInt(amountSlider.value);
    amountValue.textContent = formatRupiah(amount);
}

// Set quick transaction
function setQuickTransaction(type) {
    if (type === 'safe') {
        locationSelect.value = "jakarta";
        amountSlider.value = "2000000";
        transactionTypeSelect.value = "payment";
        timeSelect.value = "normal";
    } else {
        locationSelect.value = "newyork";
        amountSlider.value = "50000000";
        transactionTypeSelect.value = "transfer";
        timeSelect.value = "night";
    }
    
    updateAmountDisplay();
    showToast(`Transaksi ${type === 'safe' ? 'aman' : 'mencurigakan'} disetel`, 'success');
}

// ===== TRANSACTION ANALYSIS =====
async function analyzeTransaction() {
    const location = locationSelect.value;
    const amount = parseInt(amountSlider.value);
    const transactionType = transactionTypeSelect.value;
    const time = timeSelect.value;
    
    // Show loading
    showLoading();
    
    try {
        // Try backend API
        const result = await detectFraudAPI(location, amount, transactionType, time);
        displayResult(result, location, amount, transactionType, time);
        addToHistory(location, amount, transactionType, time, result.status, result.fraudScore);
        updateStats(result.status);
        
        const msg = result.status === "safe" 
            ? "Transaksi aman terdeteksi" 
            : result.status === "warning" 
                ? "Transaksi mencurigakan terdeteksi" 
                : "Kemungkinan penipuan terdeteksi!";
        
        showToast(msg, result.status === "safe" ? "success" : result.status === "warning" ? "warning" : "error");
        
    } catch (error) {
        console.error('Backend error, using local detection:', error);
        
        // Fallback to local
        const result = detectFraudLocal(location, amount, transactionType, time);
        displayResult(result, location, amount, transactionType, time);
        addToHistory(location, amount, transactionType, time, result.status, result.fraudScore);
        updateStats(result.status);
        
        showToast('Menggunakan deteksi lokal', 'warning');
    }
    
    hideLoading();
    
    // Show result section
    resultSection.style.display = 'block';
    
    // Scroll to result
    setTimeout(() => {
        resultSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 300);
}

// Fraud detection via API
async function detectFraudAPI(location, amount, transactionType, time) {
    const locationMapped = LOCATION_MAPPING[location] || "Texas";
    const amountUSD = amount * RUPIAH_TO_USD;
    
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.detect}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            location: locationMapped,
            amount: amountUSD
        })
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    const isFraud = data.prediction === "Fraud";
    
    let fraudScore = isFraud ? 85 : 15;
    let riskFactors = [];
    
    if (amount > 75000000) {
        fraudScore = Math.min(100, fraudScore + 15);
        riskFactors.push("Transaksi sangat besar (> Rp 75 juta)");
    } else if (amount > 30000000) {
        fraudScore = Math.min(100, fraudScore + 10);
        riskFactors.push("Transaksi besar (> Rp 30 juta)");
    }
    
    if (location !== userPreferences.homeLocation) {
        fraudScore = Math.min(100, fraudScore + 10);
        riskFactors.push(`Lokasi tidak biasa (${getLocationName(location)})`);
    }
    
    if (["transfer", "withdrawal"].includes(transactionType)) {
        fraudScore = Math.min(100, fraudScore + 10);
        riskFactors.push(`Jenis transaksi berisiko`);
    }
    
    if (time === "night") {
        fraudScore = Math.min(100, fraudScore + 15);
        riskFactors.push("Transaksi malam hari");
    }
    
    riskFactors.push(`ML Model: ${data.prediction}`);
    
    let status, message, icon;
    
    if (fraudScore >= 70) {
        status = "fraud";
        message = "BERISIKO TINGGI";
        icon = "exclamation-triangle";
    } else if (fraudScore >= 40) {
        status = "warning";
        message = "MENCURIGAKAN";
        icon = "exclamation-circle";
    } else {
        status = "safe";
        message = "AMAN";
        icon = "check-circle";
    }
    
    return { status, fraudScore, riskFactors, message, icon };
}

// Local fraud detection
function detectFraudLocal(location, amount, transactionType, time) {
    let fraudScore = 0;
    let riskFactors = [];
    
    if (amount > 75000000) {
        fraudScore += 40;
        riskFactors.push("Transaksi sangat besar");
    } else if (amount > 30000000) {
        fraudScore += 25;
        riskFactors.push("Transaksi besar");
    }
    
    if (location !== userPreferences.homeLocation) {
        fraudScore += 20;
        riskFactors.push(`Lokasi tidak biasa`);
    }
    
    if (["transfer", "withdrawal"].includes(transactionType)) {
        fraudScore += 15;
        riskFactors.push("Jenis transaksi berisiko");
    }
    
    if (time === "night") {
        fraudScore += 20;
        riskFactors.push("Transaksi malam hari");
    }
    
    riskFactors.push("⚠️ Mode offline");
    
    fraudScore = Math.max(0, Math.min(fraudScore, 100));
    
    let status, message, icon;
    
    if (fraudScore >= 70) {
        status = "fraud";
        message = "BERISIKO TINGGI";
        icon = "exclamation-triangle";
    } else if (fraudScore >= 40) {
        status = "warning";
        message = "MENCURIGAKAN";
        icon = "exclamation-circle";
    } else {
        status = "safe";
        message = "AMAN";
        icon = "check-circle";
    }
    
    return { status, fraudScore, riskFactors, message, icon };
}

// Display result
function displayResult(result, location, amount, transactionType, time) {
    statusIcon.innerHTML = `<i class="fas fa-${result.icon}"></i>`;
    statusIcon.className = `status-icon-mobile ${result.status}`;
    statusText.textContent = result.message;
    statusText.className = `status-text-mobile ${result.status}`;
    
    statusDetails.textContent = `${getLocationName(location)} • Rp ${formatRupiah(amount)}`;
    
    const confidence = 100 - result.fraudScore;
    confidenceValue.textContent = `${confidence}%`;
    meterFill.style.width = `${confidence}%`;
    
    riskList.innerHTML = result.riskFactors.map(factor => 
        `<li><i class="fas fa-exclamation-circle"></i> ${factor}</li>`
    ).join('');
    
    recommendationText.textContent = getRecommendation(result.status, result.fraudScore);
}

// ===== HISTORY FUNCTIONS =====
function addToHistory(location, amount, transactionType, time, status, fraudScore) {
    const historyItem = {
        location,
        amount,
        type: transactionType,
        time,
        status,
        fraudScore,
        timestamp: getCurrentTimestamp()
    };
    
    addHistoryCard(historyItem);
    updateNoHistoryVisibility();
}

function addHistoryCard(item) {
    const card = document.createElement('div');
    card.className = `history-item ${item.status}`;
    card.dataset.status = item.status;
    
    card.innerHTML = `
        <div class="history-item-header">
            <div class="history-location">
                <i class="fas fa-map-marker-alt"></i> ${getLocationName(item.location)}
            </div>
            <div class="history-time">${item.timestamp}</div>
        </div>
        <div class="history-amount">Rp ${formatRupiah(item.amount)}</div>
        <div class="history-details">
            <div><i class="fas fa-credit-card"></i> ${getTransactionTypeName(item.type)}</div>
            <div><i class="fas fa-clock"></i> ${getTimeName(item.time)}</div>
        </div>
        <div class="history-footer">
            <div class="history-status ${item.status}">
                ${getStatusText(item.status)}
            </div>
            <div>${item.fraudScore}% risiko</div>
        </div>
    `;
    
    historyContainer.prepend(card);
}

function filterHistory(chip) {
    const filter = chip.dataset.filter;
    
    filterChips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    
    const cards = historyContainer.querySelectorAll('.history-item');
    let visibleCount = 0;
    
    cards.forEach(card => {
        if (filter === 'all' || card.dataset.status === filter) {
            card.style.display = 'block';
            visibleCount++;
        } else {
            card.style.display = 'none';
        }
    });
    
    noHistory.style.display = visibleCount === 0 ? 'flex' : 'none';
}

function updateNoHistoryVisibility() {
    const hasHistory = historyContainer.children.length > 0;
    noHistory.style.display = hasHistory ? 'none' : 'flex';
}

function exportHistory() {
    const cards = historyContainer.querySelectorAll('.history-item');
    if (cards.length === 0) {
        showToast('Belum ada riwayat untuk diekspor', 'warning');
        return;
    }
    
    let csvContent = "Lokasi,Jumlah,Jenis,Waktu,Status,Risiko,Timestamp\n";
    
    cards.forEach(card => {
        const location = card.querySelector('.history-location').textContent.trim();
        const amount = card.querySelector('.history-amount').textContent.replace('Rp ', '').replace(/\./g, '');
        const details = card.querySelectorAll('.history-details div');
        const type = details[0].textContent.trim();
        const time = details[1].textContent.trim();
        const status = card.querySelector('.history-status').textContent.trim();
        const risk = card.querySelector('.history-footer div:last-child').textContent.replace('% risiko', '');
        const timestamp = card.querySelector('.history-time').textContent.trim();
        
        csvContent += `"${location}","${amount}","${type}","${time}","${status}","${risk}","${timestamp}"\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fraudshield_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    
    URL.revokeObjectURL(url);
    showToast('Riwayat berhasil diekspor', 'success');
}

// ===== STATISTICS =====
function updateStats(status) {
    detectionStats.total++;
    
    switch(status) {
        case "safe":
            detectionStats.safe++;
            break;
        case "warning":
            detectionStats.suspicious++;
            break;
        case "fraud":
            detectionStats.fraud++;
            break;
    }
    
    updateStatsDisplay();
}

function updateStatsDisplay() {
    safeCountElement.textContent = detectionStats.safe;
    suspiciousCountElement.textContent = detectionStats.suspicious;
    fraudCountElement.textContent = detectionStats.fraud;
    totalCountElement.textContent = detectionStats.total;
}

// ===== HELPER FUNCTIONS =====
function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID').format(amount);
}

function getLocationName(locationValue) {
    const locations = {
        "jakarta": "Jakarta",
        "bandung": "Bandung",
        "surabaya": "Surabaya",
        "bali": "Bali",
        "singapore": "Singapura",
        "kualalumpur": "KL",
        "bangkok": "Bangkok",
        "tokyo": "Tokyo",
        "newyork": "New York",
        "london": "London",
        "sydney": "Sydney",
        "other": "Lainnya"
    };
    
    return locations[locationValue] || "Unknown";
}

function getTransactionTypeName(typeValue) {
    const types = {
        "transfer": "Transfer",
        "payment": "Pembayaran",
        "withdrawal": "Penarikan",
        "purchase": "Pembelian",
        "deposit": "Deposit"
    };
    
    return types[typeValue] || "Unknown";
}

function getTimeName(timeValue) {
    const times = {
        "normal": "Normal",
        "evening": "Sore",
        "night": "Malam",
        "weekend": "Weekend"
    };
    
    return times[timeValue] || "Unknown";
}

function getStatusText(status) {
    const texts = {
        "fraud": "PENIPUAN",
        "warning": "MENCURIGAKAN",
        "safe": "AMAN"
    };
    
    return texts[status] || "UNKNOWN";
}

function getRecommendation(status, fraudScore) {
    switch(status) {
        case "fraud":
            return `Risiko sangat tinggi (${fraudScore}%). Disarankan untuk memblokir transaksi dan segera menghubungi bank.`;
        case "warning":
            return `Tanda-tanda mencurigakan (${fraudScore}%). Verifikasi dengan penerima sebelum melanjutkan.`;
        case "safe":
            return `Transaksi tampak aman (${fraudScore}% risiko). Tetap waspada terhadap aktivitas tidak biasa.`;
        default:
            return "Tidak ada rekomendasi tersedia.";
    }
}

function getCurrentTimestamp() {
    const now = new Date();
    const time = now.toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
    });
    const date = now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short'
    });
    return `${time} • ${date}`;
}

// Show toast notification
function showToast(message, type = 'success') {
    const icons = {
        success: '<i class="fas fa-check-circle"></i>',
        warning: '<i class="fas fa-exclamation-triangle"></i>',
        error: '<i class="fas fa-exclamation-circle"></i>'
    };
    
    toast.className = `toast ${type}`;
    toastIcon.innerHTML = icons[type] || icons.success;
    toastMessage.textContent = message;
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Show/hide loading
function showLoading() {
    loadingOverlay.classList.add('show');
}

function hideLoading() {
    loadingOverlay.classList.remove('show');
}

// ===== INITIALIZE APP =====
document.addEventListener('DOMContentLoaded', initApp);