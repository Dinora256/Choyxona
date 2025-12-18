// Asosiy ma'lumotlar massivi
let transactions = [];


let incomeCategories = JSON.parse(localStorage.getItem('incomeCategories')) || [
    "Choy savdosi",
    "Ovqat savdosi",
    "Ijara tushumi (agar bo'lsa)",
    "Boshqa daromad"
];

let expenseCategories = JSON.parse(localStorage.getItem('expenseCategories')) || [
    "Xomashyo (Go'sht, choy, un)",
    "Ish haqi",
    "Ijara to'lovi",
    "Kommunal to'lovlar",
    "Ta'mirlash/Uskunalar",
    "Boshqa xarajat"
];

// So'm formatiga o'tkazish funksiyasi
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('uz-UZ', {
        style: 'currency',
        currency: 'UZS',
        minimumFractionDigits: 0
    }).format(amount);
};

// ------------------------------------------
// UI (Interfeys) ni boshqarish
// ------------------------------------------

// Bo'limlarni ko'rsatish/yashirish
const showSection = (sectionId) => {
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');

    // Menyu aktiv holatini yangilash
    document.querySelectorAll('.sidebar li').forEach(li => {
        li.classList.remove('active');
    });
    // Menyu elementi orqali aktiv klassni o'rnatish
    const menuLink = document.querySelector(`.sidebar a[onclick*="${sectionId}"]`);
    if (menuLink) {
        menuLink.closest('li').classList.add('active');
    }

    // "Kirim/Chiqimlar Ro'yxati" bo'limiga o'tganda jadvalni yangilash
    if (sectionId === 'transactions') {
        clearFilters(); // Filtrlarni tozalab, to'liq ro'yxatni yuklash
    }
};

// Yangi tranzaksiya modalini (oynachasini) ochish
const showTransactionModal = (type) => {
    const modal = document.getElementById('transactionModal');
    const title = document.getElementById('modal-title');
    const categorySelect = document.getElementById('category');
    const typeInput = document.getElementById('transaction-type');

    // Toifalarni tanlangan turga ko'ra yangilash
    const categories = type === 'income' ? incomeCategories : expenseCategories;
    
    categorySelect.innerHTML = categories.map(cat => 
        `<option value="${cat}">${cat}</option>`
    ).join('');

    title.textContent = type === 'income' ? "➕ Daromad Kiritish" : "➖ Xarajat Kiritish";
    typeInput.value = type;

    modal.style.display = 'block';
};

// Modalni yopish
const closeModal = () => {
    document.getElementById('transactionModal').style.display = 'none';
    document.getElementById('transactionForm').reset();
};

// Modal tashqarisiga bosilganda yopish
window.onclick = (event) => {
    const modal = document.getElementById('transactionModal');
    if (event.target == modal) {
        closeModal();
    }
};

// ------------------------------------------
// Hisob-kitob va Ma'lumotlarni Yangilash
// ------------------------------------------

// Karta ma'lumotlarini (foyda/xarajat) hisoblash va yangilash
const updateSummary = () => {
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(t => {
        if (t.type === 'income') {
            totalIncome += t.amount;
        } else if (t.type === 'expense') {
            totalExpense += t.amount;
        }
    });

    const netProfit = totalIncome - totalExpense;

    document.getElementById('total-income').textContent = formatCurrency(totalIncome);
    document.getElementById('total-expense').textContent = formatCurrency(totalExpense);
    document.getElementById('net-profit').textContent = formatCurrency(netProfit);
    
    // Foyda/Zarar rangini o'rnatish
    const netProfitElement = document.getElementById('net-profit');
    // CSS stillaridagi ranglarni ishlatish
    if (netProfit > 0) {
        netProfitElement.style.color = 'var(--success-color)';
    } else if (netProfit < 0) {
        netProfitElement.style.color = 'var(--danger-color)';
    } else {
        netProfitElement.style.color = 'var(--net-color)';
    }
};

// Tranzaksiyalarni jadvalga chiqarish (Dashboard uchun, so'nggi 10 ta)
const renderTransactions = () => {
    const tableBody = document.getElementById('transactions-body');
    tableBody.innerHTML = ''; // Jadvalni tozalash

    if (transactions.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 20px;">Hozircha tranzaksiya yo\'q.</td></tr>';
        return;
    }

    // So'nggi 10 ta tranzaksiyani chiqarish (va sanasi bo'yicha yangidan eskisiga tartiblash)
    const recentTransactions = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);

    recentTransactions.forEach(t => {
        const row = tableBody.insertRow();
        
        const dateCell = row.insertCell();
        dateCell.textContent = new Date(t.date).toLocaleDateString('uz-UZ');

        const typeCell = row.insertCell();
        typeCell.textContent = t.type === 'income' ? 'Daromad' : 'Xarajat';
        typeCell.style.color = t.type === 'income' ? 'var(--success-color)' : 'var(--danger-color)';
        typeCell.style.fontWeight = '600';

        const descCell = row.insertCell();
        descCell.textContent = `${t.category} (${t.description || 'Izoh yo\'q'})`;

        const amountCell = row.insertCell();
        amountCell.textContent = formatCurrency(t.amount);
        amountCell.style.fontWeight = '700';
    });
};

// ------------------------------------------
// "Kirim/Chiqimlar Ro'yxati" bo'limi funksiyalari (To'liq jadval, filtrlash, o'chirish)
// ------------------------------------------

// Barcha tranzaksiyalarni chiqarish (filtrlar bilan birga)
const renderFullTransactionsList = (filteredList = transactions) => {
    const tableBody = document.getElementById('all-transactions-body');
    const noMessage = document.getElementById('no-transactions-message');
    tableBody.innerHTML = '';
    
    // Sanaga teskari tartibda saralash (yangidan eskisiga)
    const sortedList = [...filteredList].sort((a, b) => new Date(b.date) - new Date(a.date));

    if (sortedList.length === 0) {
        noMessage.style.display = 'block';
        return;
    }

    noMessage.style.display = 'none';

    sortedList.forEach(t => {
        const row = tableBody.insertRow();
        
        // 1. Sana
        row.insertCell().textContent = new Date(t.date).toLocaleDateString('uz-UZ');

        // 2. Turi (Daromad/Xarajat)
        const typeCell = row.insertCell();
        typeCell.textContent = t.type === 'income' ? 'Daromad' : 'Xarajat';
        typeCell.style.color = t.type === 'income' ? 'var(--success-color)' : 'var(--danger-color)';
        typeCell.style.fontWeight = '600';
        
        // 3. Toifa
        row.insertCell().textContent = t.category;

        // 4. Izoh
        row.insertCell().textContent = t.description || '—';

        // 5. Summa
        const amountCell = row.insertCell();
        amountCell.textContent = formatCurrency(t.amount);
        amountCell.style.fontWeight = '700';

        // 6. O'chirish tugmasi
        const deleteCell = row.insertCell();
        deleteCell.innerHTML = `<button class="delete-btn" onclick="deleteTransaction(${t.id})"><i class="fas fa-trash"></i></button>`;
    });
};

// Tranzaksiyalarni filtrlash
const filterTransactions = () => {
    const filterType = document.getElementById('filter-type').value;
    const dateFrom = document.getElementById('filter-date-from').value;
    const dateTo = document.getElementById('filter-date-to').value;

    let filtered = transactions;

    // 1. Tur bo'yicha filtrlash
    if (filterType !== 'all') {
        filtered = filtered.filter(t => t.type === filterType);
    }

    // 2. Sana bo'yicha filtrlash
    if (dateFrom) {
        // Sana 00:00:00 da boshlanishini ta'minlash
        const fromDate = new Date(dateFrom);
        fromDate.setHours(0, 0, 0, 0); 
        
        filtered = filtered.filter(t => new Date(t.date).getTime() >= fromDate.getTime());
    }

    if (dateTo) {
        // Sana 23:59:59 da tugashini ta'minlash
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        
        filtered = filtered.filter(t => new Date(t.date).getTime() <= toDate.getTime());
    }

    renderFullTransactionsList(filtered);
};

// Filtrni tozalash
const clearFilters = () => {
    document.getElementById('filter-type').value = 'all';
    document.getElementById('filter-date-from').value = '';
    document.getElementById('filter-date-to').value = '';
    renderFullTransactionsList(transactions);
};

// Tranzaksiyani o'chirish
const deleteTransaction = (id) => {
    if (confirm("Haqiqatan ham ushbu tranzaksiyani o'chirmoqchimisiz?")) {
        // Tranzaksiyani massivdan olib tashlash
        transactions = transactions.filter(t => t.id !== id);
        
        // Local Storagedagi ma'lumotni yangilash
        localStorage.setItem('choyxona_transactions', JSON.stringify(transactions));
        
        // Barcha ko'rinishlarni yangilash
        updateSummary();
        renderTransactions(); // Dashboard jadvalini yangilash
        // Jadvalni filtrlar holatiga ko'ra yangilash
        const currentSection = document.querySelector('.content-section.active').id;
        if (currentSection === 'transactions') {
            filterTransactions(); // O'chirishdan keyin joriy filtrlar bo'yicha yangilash
        } else {
            renderFullTransactionsList();
        }
        
        alert("Tranzaksiya o'chirildi.");
    }
};

// ------------------------------------------
// Forma yuborishni qayta ishlash
// ------------------------------------------

document.getElementById('transactionForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const type = document.getElementById('transaction-type').value;
    const amount = parseInt(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const description = document.getElementById('description').value;

    const newTransaction = {
        // Tranzaksiya ID si uchun hozirgi vaqt millisekundlarda
        id: Date.now(),
        date: new Date().toISOString(),
        type: type,
        amount: amount,
        category: category,
        description: description
    };

    transactions.push(newTransaction);
    
    // Ma'lumotlarni local Storageda saqlash
    localStorage.setItem('choyxona_transactions', JSON.stringify(transactions));

    updateSummary();
    renderTransactions();
    // Agar Kirim/Chiqimlar sahifasida bo'lsa, uni ham yangilash
    if (document.querySelector('.content-section.active').id === 'transactions') {
         renderFullTransactionsList();
    }
    
    closeModal(); // Modalni yopish

    alert(`${type === 'income' ? 'Daromad' : 'Xarajat'} muvaffaqiyatli kiritildi!`);
});

// ------------------------------------------
// Boshlanishda yuklash (Initialization)
// ------------------------------------------

const init = () => {
    // Local Storagedan ma'lumotlarni yuklash
    const savedTransactions = localStorage.getItem('choyxona_transactions');
    if (savedTransactions) {
        transactions = JSON.parse(savedTransactions);
    }

    updateSummary();
    renderTransactions();
    renderFullTransactionsList();
    
    // Dashboard bo'limini aktiv qilish
    showSection('dashboard');
};

// Sahifa yuklanganda ishga tushirish
document.addEventListener('DOMContentLoaded', init);
// ==========================================
// Hisobotlar Bo'limi Funksiyalari
// ==========================================

let profitExpenseChartInstance = null;
let expenseCategoryChartInstance = null;

// 1. Ma'lumotlarni tanlangan davrga ko'ra filtrlash funksiyasi
const filterDataByPeriod = (period) => {
    const today = new Date();
    let startDate;

    switch (period) {
        case 'last_30_days':
            startDate = new Date(today.getTime() - (30 * 24 * 60 * 60 * 1000));
            break;
        case 'current_month':
            startDate = new Date(today.getFullYear(), today.getMonth(), 1);
            break;
        case 'current_year':
            startDate = new Date(today.getFullYear(), 0, 1);
            break;
        case 'all':
        default:
            return transactions; 
    }

    // Har bir tranzaksiyani sanasi startDate dan keyin ekanligini tekshirish
    return transactions.filter(t => new Date(t.date).getTime() >= startDate.getTime());
};

// 2. Chiziqli Grafik (Daromad/Xarajat Trendi) yaratish
const createProfitExpenseChart = (data) => {
    // Agar eski grafik mavjud bo'lsa, uni yo'qotish
    if (profitExpenseChartInstance) {
        profitExpenseChartInstance.destroy();
    }

    // Kunlik daromad va xarajatlarni hisoblash
    const dailyData = data.reduce((acc, t) => {
        const dateKey = new Date(t.date).toLocaleDateString('uz-UZ');
        if (!acc[dateKey]) {
            acc[dateKey] = { income: 0, expense: 0 };
        }
        if (t.type === 'income') {
            acc[dateKey].income += t.amount;
        } else {
            acc[dateKey].expense += t.amount;
        }
        return acc;
    }, {});

    const labels = Object.keys(dailyData).sort(); // Sanalarni tartiblash
    const incomeData = labels.map(date => dailyData[date].income);
    const expenseData = labels.map(date => dailyData[date].expense);

    const ctx = document.getElementById('profitExpenseChart').getContext('2d');
    profitExpenseChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: "Daromad (so'm)",
                    data: incomeData,
                    borderColor: 'var(--success-color)', // Yashil
                    backgroundColor: 'rgba(40, 167, 69, 0.1)',
                    fill: true,
                    tension: 0.3
                },
                {
                    label: "Xarajat (so'm)",
                    data: expenseData,
                    borderColor: 'var(--danger-color)', // Qizil
                    backgroundColor: 'rgba(220, 53, 69, 0.1)',
                    fill: true,
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
};

// 3. Aylanma Grafik (Xarajatlar taqsimoti) yaratish
const createExpenseCategoryChart = (data) => {
    if (expenseCategoryChartInstance) {
        expenseCategoryChartInstance.destroy();
    }

    const expenseOnly = data.filter(t => t.type === 'expense');

    // Toifalar bo'yicha xarajatlarni jamlash
    const categoryTotals = expenseOnly.reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
    }, {});

    const labels = Object.keys(categoryTotals);
    const chartData = Object.values(categoryTotals);
    
    // Tasodifiy ranglar generatori
    const backgroundColors = labels.map((_, index) => {
        const colors = [
            '#008080', '#17a2b8', '#ffc107', '#28a745', '#dc3545', 
            '#6f42c1', '#fd7e14', '#20c997', '#e83e8c', '#adb5bd'
        ];
        return colors[index % colors.length];
    });

    const ctx = document.getElementById('expenseCategoryChart').getContext('2d');
    expenseCategoryChartInstance = new Chart(ctx, {
        type: 'doughnut', // Doughnut - aylanma grafikning chiroyliroq turi
        data: {
            labels: labels,
            datasets: [{
                data: chartData,
                backgroundColor: backgroundColors,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                }
            }
        }
    });
};

// 4. Hisobotlarni yaratishni ishga tushiruvchi funksiya
const generateReports = () => {
    const period = document.getElementById('report-period').value;
    const filteredData = filterDataByPeriod(period);

    createProfitExpenseChart(filteredData);
    createExpenseCategoryChart(filteredData);
};

// 5. showSection funksiyasiga yangilanishni qo'shish
// (Bu qismni script.js dagi mavjud showSection funksiyasiga qo'shing)
const originalShowSection = showSection; 

// showSection funksiyasini yangilash:
showSection = (sectionId) => {
    originalShowSection(sectionId); // Eski funksiyani chaqirish

    if (sectionId === 'reports') {
        // Hisobotlar bo'limiga o'tganda grafikni yaratish
        generateReports(); 
    }
};

