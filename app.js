// State
let expenses = [];
const STORAGE_KEY = 'naluri_najwa_expenses';

// Categories Configuration (Keywords for "AI" detection)
const CATEGORIES = {
    food: { label: 'Makanan', icon: 'fa-utensils', color: '#FF6384', keywords: ['makan', 'minum', 'kopi', 'nasi', 'sarapan', 'siang', 'malam', 'cemilan', 'snack', 'restaurant', 'warung'] },
    transport: { label: 'Transport', icon: 'fa-car', color: '#36A2EB', keywords: ['taxi', 'grab', 'gojek', 'uber', 'bensin', 'parkir', 'tol', 'kereta', 'bus'] },
    utilities: { label: 'Tagihan', icon: 'fa-bolt', color: '#FFCE56', keywords: ['listrik', 'air', 'internet', 'pulsa', 'paket', 'wifi', 'netflix', 'spotify'] },
    shopping: { label: 'Belanja', icon: 'fa-bag-shopping', color: '#4BC0C0', keywords: ['baju', 'sepatu', 'tas', 'belanja', 'supermarket', 'mall'] },
    entertainment: { label: 'Hiburan', icon: 'fa-film', color: '#9966FF', keywords: ['nonton', 'bioskop', 'game', 'wisata', 'liburan', 'karaoke'] },
    health: { label: 'Kesehatan', icon: 'fa-heart-pulse', color: '#FF9F40', keywords: ['obat', 'dokter', 'rs', 'klinik', 'vitamin'] },
    other: { label: 'Lainnya', icon: 'fa-circle-question', color: '#C9CBCF', keywords: [] }
};

// DOM Elements
const inputField = document.getElementById('expenseInput');
const addBtn = document.getElementById('addBtn');
const transactionList = document.getElementById('transactionList');
const dailyTotalEl = document.getElementById('dailyTotal');
const monthlyTotalEl = document.getElementById('monthlyTotal');
const aiAdviceText = document.getElementById('aiAdviceText');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    renderDashboard();
});

// Event Listeners
addBtn.addEventListener('click', handleAddExpense);
inputField.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleAddExpense();
});

// Core "AI" Logic
function parseInput(text) {
    if (!text) return null;

    // 1. Extract Amount (Looking for numbers with k, rb, or just digits)
    // Regex matches: 50000, 50k, 50.000, 50rb
    const amountRegex = /(\d+[\.,]?\d*\s*[kK|rb|RB]?)/g;
    const amountMatches = text.match(amountRegex);

    let amount = 0;
    let desc = text;

    if (amountMatches) {
        // Take the last match as the most likely amount
        const rawAmount = amountMatches[amountMatches.length - 1];

        // Remove amount string from description
        desc = text.replace(rawAmount, '').trim();

        // Convert string to number
        let cleanAmount = rawAmount.toLowerCase().replace(/[,.]/g, ''); // Remove separators

        if (cleanAmount.includes('k') || cleanAmount.includes('rb')) {
            cleanAmount = cleanAmount.replace(/[krb]/g, '');
            amount = parseFloat(cleanAmount) * 1000;
        } else {
            amount = parseFloat(cleanAmount);
        }
    }

    // 2. Determine Category
    let detectedCategory = 'other';
    const lowerText = text.toLowerCase();

    for (const [key, config] of Object.entries(CATEGORIES)) {
        if (config.keywords.some(keyword => lowerText.includes(keyword))) {
            detectedCategory = key;
            break;
        }
    }

    // Fallback if desc is empty or valid amount not found
    if (!amount || amount <= 0) return null;
    if (!desc) desc = CATEGORIES[detectedCategory].label;

    return {
        id: Date.now(),
        date: new Date().toISOString(),
        description: desc.charAt(0).toUpperCase() + desc.slice(1),
        amount: amount,
        category: detectedCategory
    };
}

// Handlers
function handleAddExpense() {
    const text = inputField.value.trim();
    if (!text) return;

    // Simulate AI thinking
    const btnContent = addBtn.innerHTML;
    addBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    addBtn.disabled = true;

    setTimeout(() => {
        const expense = parseInput(text);

        if (expense) {
            expenses.unshift(expense);
            saveData();
            renderDashboard();
            inputField.value = '';
            showTemporaryFeedback("Tercatat!", "success");
        } else {
            showTemporaryFeedback("Gagal mengenali jumlah. Coba 'Makan 20k'", "error");
        }

        addBtn.innerHTML = btnContent;
        addBtn.disabled = false;
    }, 600); // 600ms delay for "AI" feel
}

function showTemporaryFeedback(msg, type) {
    // Simple alert for now, can be improved
    // You could put this into the aiFeedback div
    const feedbackEl = document.getElementById('aiFeedback');
    feedbackEl.textContent = msg;
    feedbackEl.className = `ai-feedback show ${type}`;
    feedbackEl.classList.remove('hidden');

    setTimeout(() => {
        feedbackEl.classList.add('hidden');
    }, 3000);
}

// Data Persistence
function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
}

function loadData() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) expenses = JSON.parse(data);
}

// Rendering
function renderDashboard() {
    renderList();
    renderSummary();
    renderChart();
    renderAdvice();
}

function renderList() {
    transactionList.innerHTML = '';

    if (expenses.length === 0) {
        transactionList.innerHTML = `
            <li class="empty-state">
                <i class="fa-solid fa-receipt"></i>
                <p>Belum ada transaksi</p>
            </li>`;
        return;
    }

    // Show last 10
    expenses.slice(0, 10).forEach(ex => {
        const catConfig = CATEGORIES[ex.category];
        const item = document.createElement('li');
        item.className = 'transaction-item';
        item.innerHTML = `
            <div class="t-info">
                <div class="t-icon" style="color: ${catConfig.color}">
                    <i class="fa-solid ${catConfig.icon}"></i>
                </div>
                <div class="t-details">
                    <h4>${ex.description}</h4>
                    <span>${new Date(ex.date).toLocaleDateString()} • ${catConfig.label}</span>
                </div>
            </div>
            <div class="t-amount">Rp ${formatCurrency(ex.amount)}</div>
        `;
        transactionList.appendChild(item);
    });
}

function renderSummary() {
    const today = new Date().toDateString();
    const currentMonth = new Date().getMonth();

    const daily = expenses
        .filter(e => new Date(e.date).toDateString() === today)
        .reduce((sum, e) => sum + e.amount, 0);

    const monthly = expenses
        .filter(e => new Date(e.date).getMonth() === currentMonth)
        .reduce((sum, e) => sum + e.amount, 0);

    dailyTotalEl.textContent = `Rp ${formatCurrency(daily)}`;
    monthlyTotalEl.textContent = `Rp ${formatCurrency(monthly)}`;
}

let chartInstance = null;
function renderChart() {
    const ctx = document.getElementById('categoryChart').getContext('2d');

    // Aggregate data
    const catTotals = {};
    expenses.forEach(e => {
        if (!catTotals[e.category]) catTotals[e.category] = 0;
        catTotals[e.category] += e.amount;
    });

    const labels = Object.keys(catTotals).map(k => CATEGORIES[k].label);
    const data = Object.keys(catTotals).map(k => catTotals[k]);
    const colors = Object.keys(catTotals).map(k => CATEGORIES[k].color);

    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#fff', font: { family: 'Outfit' } }
                }
            }
        }
    });
}

function renderAdvice() {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    if (total === 0) return;

    // Simple rule-based "AI"
    let advice = "";
    if (total > 5000000) {
        advice = "Wah, pengeluaranmu cukup besar bulan ini. Coba cek kategori 'Hiburan' ya!";
    } else if (expenses.length > 5 && expenses[0].category === 'food') {
        advice = "Sering jajan ya? Masak sendiri bisa lebih hemat lho!";
    } else {
        advice = "Pola pengeluaranmu cukup stabil. Pertahankan!";
    }

    aiAdviceText.textContent = advice;
}

function formatCurrency(num) {
    return new Intl.NumberFormat('id-ID').format(num);
}
