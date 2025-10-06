/* ---------------------------
   UI Manipulation Utilities
--------------------------- */
const UI = {
  init() {
    this.cacheDom();
    this.bindEvents();
    this.render();
    this.handleDueDebtsNotifications(); // Check for due debts on startup
  },
  
  cacheDom() {
    // Summary elements
    this.summary = {
      netBalance: document.getElementById("netBalance"),
      personalAlloc: document.getElementById("personalAlloc"),
      expensesAlloc: document.getElementById("expensesAlloc"),
      investmentsAlloc: document.getElementById("investmentsAlloc"),
      totalDebts: document.getElementById("totalDebts"),
    };

    // Tabs and content
    this.tabs = document.querySelectorAll(".tab");
    this.tabContents = document.querySelectorAll(".tab-content");

    // Modals
    this.modals = {
      transaction: document.getElementById("transactionModal"),
      debt: document.getElementById("debtModal"),
      settings: document.getElementById("settingsModal"),
      customAlert: document.getElementById("customAlertModal"),
    };

    // List containers
    this.transactionsContainer = document.getElementById("transactionsContainer");
    this.debtsContainer = document.getElementById("debtsContainer");

    // Forms
    this.forms = {
      transaction: document.getElementById("transactionForm"),
      debt: document.getElementById("debtForm"),
      settings: document.getElementById("settingsForm"),
    };

    // Action Buttons
    this.addTransactionBtn = document.getElementById("addTransactionBtn");
    this.addDebtBtn = document.getElementById("addDebtBtn");
    this.settingsBtn = document.getElementById("settingsBtn");

    // Reports & Filtering
    this.reportFrom = document.getElementById("reportFrom");
    this.reportTo = document.getElementById("reportTo");
    this.applyReportFilterBtn = document.getElementById("applyReportFilter");
    this.exportPdfBtn = document.getElementById("exportPdfBtn");
    this.transactionSearch = document.getElementById('transactionSearch');
    this.clearTransactionFilterBtn = document.getElementById('clearTransactionFilter');

    // Dark Mode
    this.darkModeToggle = document.getElementById("darkModeToggle");

    // Backup buttons
    this.exportBackupBtn = document.getElementById("exportBackupBtn");
    this.importBackupBtn = document.getElementById("importBackupBtn");
    this.importFile = document.getElementById("importFile");

    // Notifications
    this.toastContainer = document.getElementById("toastContainer");
  },

  bindEvents() {
    // Tab switching
    this.tabs.forEach(tab => tab.addEventListener("click", (e) => this.switchTab(e.target)));

    // Modal triggers
    this.addTransactionBtn.onclick = () => this.openModal(this.modals.transaction);
    this.addDebtBtn.onclick = () => this.openModal(this.modals.debt);
    this.settingsBtn.onclick = () => {
        this.populateSettingsForm();
        this.openModal(this.modals.settings);
    };

    // Close modals
    document.querySelectorAll("[data-close]").forEach(btn => {
      btn.onclick = () => this.closeModal(document.getElementById(btn.dataset.close));
    });

    // Form submissions
    this.forms.transaction.addEventListener("submit", this.handleTransactionSubmit.bind(this));
    this.forms.debt.addEventListener("submit", this.handleDebtSubmit.bind(this));
    this.forms.settings.addEventListener("submit", this.handleSettingsSubmit.bind(this));

    // Bubble selectors in modals
    document.querySelectorAll('.bubble-selector').forEach(selector => {
        selector.addEventListener('click', e => {
            if (e.target.classList.contains('bubble')) {
                // Deselect siblings
                [...selector.children].forEach(child => child.classList.remove('active'));
                // Select clicked button
                e.target.classList.add('active');
                
                // Show/hide expense type field based on transaction type
                if (selector.dataset.name === 'type') {
                    const expenseTypeField = document.getElementById('expenseTypeField');
                    if (e.target.dataset.value === 'expense') {
                        expenseTypeField.style.display = 'block';
                    } else {
                        expenseTypeField.style.display = 'none';
                    }
                }
            }
        });
    });
    
    // Allocation inputs real-time validation
    const allocationInputs = this.forms.settings.querySelectorAll('input[type="number"]');
    allocationInputs.forEach(input => {
        input.addEventListener('input', () => {
            const personal = parseFloat(this.forms.settings.personal.value) || 0;
            const expenses = parseFloat(this.forms.settings.expenses.value) || 0;
            const investments = parseFloat(this.forms.settings.investments.value) || 0;
            const total = personal + expenses + investments;
            document.getElementById('allocationTotal').textContent = total;
            
            if (total !== 100) {
                document.getElementById('allocationTotalError').classList.remove('hidden');
            } else {
                document.getElementById('allocationTotalError').classList.add('hidden');
            }
        });
    });
    
    // Transaction action buttons
    this.transactionsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-transaction')) {
            const id = e.target.dataset.id;
            if (confirm('هل أنت متأكد من حذف هذه المعاملة؟')) {
                DataStore.deleteTransaction(id);
                this.render();
                this.showToast('تم حذف المعاملة بنجاح', 'success');
            }
        }
        if (e.target.classList.contains('edit-transaction')) {
            const id = e.target.dataset.id;
            this.editTransaction(id);
        }
    });
    
    // Debt action buttons
    this.debtsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-debt')) {
            const id = e.target.dataset.id;
            if (confirm('هل أنت متأكد من حذف هذا الدين؟')) {
                DataStore.deleteDebt(id);
                this.render();
                this.showToast('تم حذف الدين بنجاح', 'success');
            }
        }
        if (e.target.classList.contains('pay-debt')) {
            const id = e.target.dataset.id;
            DataStore.payDebt(id);
            this.render();
            this.showToast('تم تسجيل الدين كمسدد', 'success');
        }
        if (e.target.classList.contains('edit-debt')) {
            const id = e.target.dataset.id;
            this.editDebt(id);
        }
    });

    // Dark mode
    this.darkModeToggle.onchange = this.handleDarkModeToggle.bind(this);
    
    // Reports Filter
    this.applyReportFilterBtn.onclick = () => {
        // Get current active time filter
        const activeTimeBtn = document.querySelector('.time-btn.active');
        const daysFilter = activeTimeBtn ? activeTimeBtn.dataset.days : 'all';
        
        Reports.renderReportCharts(
            this.reportFrom.value ? new Date(this.reportFrom.value) : null,
            this.reportTo.value ? new Date(this.reportTo.value) : null,
            daysFilter
        );
    };
    
    // PDF Export
    this.exportPdfBtn.onclick = () => {
        Reports.exportToPdf(
            this.reportFrom.value ? new Date(this.reportFrom.value) : null,
            this.reportTo.value ? new Date(this.reportTo.value) : null
        );
    };

    // Transaction live search/filter
    this.transactionSearch.addEventListener('input', (e) => this.renderTransactions(e.target.value));
    this.clearTransactionFilterBtn.onclick = () => {
        this.transactionSearch.value = '';
        this.renderTransactions();
    };
    
    // Backup functionality
    this.exportBackupBtn.onclick = () => this.exportBackup();
    this.importBackupBtn.onclick = () => this.importFile.click();
    this.importFile.onchange = (e) => this.importBackup(e);
    
    // Time filter buttons for income vs expense chart
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('time-btn')) {
        // Remove active class from all buttons
        document.querySelectorAll('.time-btn').forEach(btn => btn.classList.remove('active'));
        // Add active class to clicked button
        e.target.classList.add('active');
        
        // Get the days filter value
        const daysFilter = e.target.dataset.days;
        
        // Re-render the chart with the new filter
        Reports.renderReportCharts(
          this.reportFrom.value ? new Date(this.reportFrom.value) : null,
          this.reportTo.value ? new Date(this.reportTo.value) : null,
          daysFilter
        );
      }
    });
  },
  
  /* --- Rendering Methods --- */
  render() {
    this.applyTheme();
    this.renderSummary();
    this.renderTransactions();
    this.renderDebts();
    Reports.renderMainBalanceChart(this.filterTransactionsByCategory.bind(this));
    // Render with default filter (today)
    Reports.renderReportCharts(null, null, 1);
  },

  renderSummary() {
    const transactions = DataStore.getTransactions();
    const debts = DataStore.getDebts();
    const settings = DataStore.getSettings();

    const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const netBalance = totalIncome - totalExpenses;
    
    // Calculate initial allocations
    const personalAlloc = (totalIncome * settings.allocation.personal) / 100;
    const expensesAlloc = (totalIncome * settings.allocation.expenses) / 100;
    const investmentsAlloc = (totalIncome * settings.allocation.investments) / 100;
    
    // Calculate spent amounts by expense type
    const personalSpent = transactions
      .filter(t => t.type === 'expense' && t.expenseType === 'personal')
      .reduce((s, t) => s + t.amount, 0);
    const expensesSpent = transactions
      .filter(t => t.type === 'expense' && t.expenseType === 'expenses')
      .reduce((s, t) => s + t.amount, 0);
    const investmentSpent = transactions
      .filter(t => t.type === 'expense' && t.expenseType === 'investment')
      .reduce((s, t) => s + t.amount, 0);
    
    // Calculate remaining amounts
    const personalRemaining = personalAlloc - personalSpent;
    const expensesRemaining = expensesAlloc - expensesSpent;
    const investmentsRemaining = investmentsAlloc - investmentSpent;
    
    const totalDebts = debts.filter(d => !d.isPaid).reduce((s, d) => s + d.amount, 0);

    this.summary.netBalance.textContent = netBalance.toFixed(2);
    this.summary.personalAlloc.textContent = personalRemaining.toFixed(2);
    this.summary.expensesAlloc.textContent = expensesRemaining.toFixed(2);
    this.summary.investmentsAlloc.textContent = investmentsRemaining.toFixed(2);
    this.summary.totalDebts.textContent = totalDebts.toFixed(2);
    
    // Add color coding for negative values
    this.summary.personalAlloc.style.color = personalRemaining < 0 ? 'var(--clr-danger)' : '';
    this.summary.expensesAlloc.style.color = expensesRemaining < 0 ? 'var(--clr-danger)' : '';
    this.summary.investmentsAlloc.style.color = investmentsRemaining < 0 ? 'var(--clr-danger)' : '';
  },
  
  renderTransactions(filter = '') {
    const searchTerm = filter.toLowerCase();
    const list = DataStore.getTransactions().filter(t => 
        (t.notes && t.notes.toLowerCase().includes(searchTerm)) || 
        (t.category && t.category.toLowerCase().includes(searchTerm))
    );

    this.clearTransactionFilterBtn.classList.toggle('hidden', !filter);

    if (!list.length) {
      this.transactionsContainer.innerHTML = `<p>${filter ? 'لا توجد نتائج بحث.' : 'لا توجد معاملات.'}</p>` ;
      return;
    }

    this.transactionsContainer.innerHTML = list.map((t, index) => {
        const categoryLabels = {
            food: 'طعام',
            transport: 'مواصلات',
            housing: 'سكن',
            health: 'صحة',
            entertainment: 'ترفيه',
            other: 'أخرى'
        };
        const expenseTypeLabels = {
            personal: 'شخصي',
            expenses: 'مصروفات مخصصة',
            investment: 'استثمار'
        };
        
        return `
        <div class="transaction-item ${t.type}" data-id="${t.id || index}">
            <div class="item-details">
                <strong>${t.notes || 'معاملة'}</strong>
                <small>${new Date(t.date).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })}</small>
                ${t.type === 'expense' ? `<span class="badge">${categoryLabels[t.category] || t.category}</span>` : ''}
                ${t.type === 'expense' && t.expenseType ? `<span class="badge badge-type">${expenseTypeLabels[t.expenseType] || t.expenseType}</span>` : ''}
            </div>
            <div class="item-actions">
                <div class="item-amount ${t.type}">
                    ${t.type === 'income' ? '+' : '-'}${t.amount.toFixed(2)}
                </div>
                <div class="action-buttons">
                    <button class="btn-icon edit-transaction" data-id="${t.id || index}" title="تعديل">✏️</button>
                    <button class="btn-icon delete-transaction" data-id="${t.id || index}" title="حذف">🗑️</button>
                </div>
            </div>
        </div>`;
    }).join("\n");
  },

  renderDebts() {
    const list = DataStore.getDebts();
    if (!list.length) {
      this.debtsContainer.innerHTML = "<p>لا توجد ديون.</p>";
      return;
    }
    this.debtsContainer.innerHTML = list.map((d, index) => `
        <div class="debt-item ${d.isPaid ? "paid" : ""}" data-id="${d.id || index}">
            <div class="item-details">
                <strong>${d.debtorName}</strong>
                <small>تاريخ الاستحقاق: ${new Date(d.dueDate).toLocaleDateString('ar-EG')}</small>
                ${d.isPaid ? '<span class="badge badge-success">تم السداد</span>' : '<span class="badge badge-warning">لم يسدد</span>'}
            </div>
            <div class="item-actions">
                <div class="item-amount">${d.amount.toFixed(2)}</div>
                <div class="action-buttons">
                    ${!d.isPaid ? `<button class="btn-icon pay-debt" data-id="${d.id || index}" title="سداد">✅</button>` : ''}
                    <button class="btn-icon edit-debt" data-id="${d.id || index}" title="تعديل">✏️</button>
                    <button class="btn-icon delete-debt" data-id="${d.id || index}" title="حذف">🗑️</button>
                </div>
            </div>
        </div>`
      ).join("\n");
  },

  /* --- Event Handlers & Actions --- */
  handleTransactionSubmit(e) {
    e.preventDefault();
    const data = new FormData(this.forms.transaction);
    const type = this.forms.transaction.querySelector('.bubble-selector[data-name="type"] .bubble.active').dataset.value;
    const category = this.forms.transaction.querySelector('.bubble-selector[data-name="category"] .bubble.active')?.dataset.value;
    const expenseType = type === 'expense' ? 
        this.forms.transaction.querySelector('.bubble-selector[data-name="expenseType"] .bubble.active')?.dataset.value : null;

    const amount = parseFloat(data.get("amount"));
    
    // Check if expense will exceed allocation
    if (type === 'expense' && expenseType) {
      const transactions = DataStore.getTransactions();
      const settings = DataStore.getSettings();
      const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      
      let allocAmount = 0;
      let spentAmount = 0;
      let allocName = '';
      
      if (expenseType === 'personal') {
        allocAmount = (totalIncome * settings.allocation.personal) / 100;
        spentAmount = transactions
          .filter(t => t.type === 'expense' && t.expenseType === 'personal')
          .reduce((s, t) => s + t.amount, 0);
        allocName = 'الشخصي';
      } else if (expenseType === 'expenses') {
        allocAmount = (totalIncome * settings.allocation.expenses) / 100;
        spentAmount = transactions
          .filter(t => t.type === 'expense' && t.expenseType === 'expenses')
          .reduce((s, t) => s + t.amount, 0);
        allocName = 'المصروفات المخصصة';
      } else if (expenseType === 'investment') {
        allocAmount = (totalIncome * settings.allocation.investments) / 100;
        spentAmount = transactions
          .filter(t => t.type === 'expense' && t.expenseType === 'investment')
          .reduce((s, t) => s + t.amount, 0);
        allocName = 'الاستثمارات';
      }
      
      const remaining = allocAmount - spentAmount;
      
      if (amount > remaining) {
        const deficit = amount - remaining;
        // Use custom alert modal instead of confirm
        return this.showCustomAlert(
          'تحذير',
          `هذا المصروف سيتجاوز المبلغ المخصص لـ${allocName}\n\nالمتبقي: ${remaining.toFixed(2)} SDG\nالمبلغ المطلوب: ${amount.toFixed(2)} SDG\nالعجز: ${deficit.toFixed(2)} SDG\n\nهل تريد المتابعة؟`,
          () => {
            // On confirm, proceed with saving
            this.saveTransactionData({
              id: Date.now(),
              type: type,
              amount: amount,
              category: type === 'expense' ? category : 'income',
              expenseType: expenseType,
              notes: data.get("notes"),
              date: new Date().toISOString(),
            });
          }
        );
      }
    }

    // If no deficit warning needed, save directly
    this.saveTransactionData({
      id: Date.now(),
      type: type,
      amount: amount,
      category: type === 'expense' ? category : 'income',
      expenseType: expenseType,
      notes: data.get("notes"),
      date: new Date().toISOString(),
    });
  },
  
  handleDebtSubmit(e) {
    e.preventDefault();
    const data = new FormData(this.forms.debt);
    const debt = {
      id: Date.now(),
      amount: parseFloat(data.get("amount")),
      debtorName: data.get("debtorName"),
      dueDate: data.get("dueDate"),
      reminder: data.get("activateReminder") === 'on',
      isPaid: false,
      dateAdded: new Date().toISOString(),
    };
    DataStore.saveDebt(debt);
    this.forms.debt.reset();
    this.closeModal(this.modals.debt);
    this.render();
  },

  handleSettingsSubmit(e) {
    e.preventDefault();
    const personal = parseFloat(this.forms.settings.personal.value) || 0;
    const expenses = parseFloat(this.forms.settings.expenses.value) || 0;
    const investments = parseFloat(this.forms.settings.investments.value) || 0;

    if (personal + expenses + investments !== 100) {
      document.getElementById('allocationTotalError').classList.remove('hidden');
      return;
    }
    document.getElementById('allocationTotalError').classList.add('hidden');

    const settings = {
      allocation: { personal, expenses, investments },
      darkMode: this.darkModeToggle.checked,
    };
    DataStore.saveSettings(settings);
    this.closeModal(this.modals.settings);
    this.render();
  },
  
  populateSettingsForm() {
      const settings = DataStore.getSettings();
      this.forms.settings.personal.value = settings.allocation.personal;
      this.forms.settings.expenses.value = settings.allocation.expenses;
      this.forms.settings.investments.value = settings.allocation.investments;
      
      // Update total
      const total = settings.allocation.personal + settings.allocation.expenses + settings.allocation.investments;
      document.getElementById('allocationTotal').textContent = total;
      
      // Dark mode
      this.darkModeToggle.checked = settings.darkMode;
  },

  handleDarkModeToggle() {
    const settings = DataStore.getSettings();
    settings.darkMode = this.darkModeToggle.checked;
    DataStore.saveSettings(settings);
    this.applyTheme();
    // Re-render charts for new theme colors
    Reports.renderMainBalanceChart(this.filterTransactionsByCategory.bind(this));
    Reports.renderReportCharts();
  },
  
  applyTheme() {
    const settings = DataStore.getSettings();
    document.documentElement.dataset.theme = settings.darkMode ? "dark" : "light";
    this.darkModeToggle.checked = settings.darkMode;
  },
  
  switchTab(tabEl) {
    this.tabs.forEach((t) => t.classList.remove("active"));
    this.tabContents.forEach((c) => c.classList.remove("active"));
    tabEl.classList.add("active");
    document.getElementById(tabEl.dataset.tab).classList.add("active");
  },
  
  openModal(el) { el.classList.remove("hidden"); },
  closeModal(el) { el.classList.add("hidden"); },

  filterTransactionsByCategory(category) {
      // Find the tab button for 'transactions' and click it
      const transactionsTab = [...this.tabs].find(tab => tab.dataset.tab === 'transactions');
      if (transactionsTab) this.switchTab(transactionsTab);
      // Set the search input value and render filtered transactions
      this.transactionSearch.value = category;
      this.renderTransactions(category);
  },

  /* --- Toast Notifications --- */
  showToast(message, type = 'info') {
    const toast = document.createElement("div");
    const icons = {
      success: '✅',
      error: '❌',
      warning: '⚠️',
      info: '💡'
    };
    
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span>${icons[type] || icons.info} ${message}</span>
        <button type="button" class="close-toast">&times;</button>
    `;
    this.toastContainer.appendChild(toast);

    const closeBtn = toast.querySelector('.close-toast');
    const removeToast = () => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    };
    
    closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeToast();
    });
    setTimeout(removeToast, 5000);
  },

  handleDueDebtsNotifications() {
      const dueDebts = DataStore.getDueDebts();
      if (dueDebts.length > 0) {
          const message = `لديك ${dueDebts.length} ديون مستحقة أو فات موعدها.` ;
          this.showToast(message, 'warning');
      }
  },
  
  // Helper function to save transaction
  saveTransactionData(tx) {
    DataStore.saveTransaction(tx);
    this.forms.transaction.reset();
    this.closeModal(this.modals.transaction);
    this.render();
    this.showToast('تمت إضافة المعاملة بنجاح', 'success');
  },
  
  // Custom alert modal function
  showCustomAlert(title, message, onConfirm, onCancel) {
    const modal = this.modals.customAlert;
    const titleEl = document.getElementById('alertTitle');
    const messageEl = document.getElementById('alertMessage');
    const confirmBtn = document.getElementById('alertConfirmBtn');
    const cancelBtn = document.getElementById('alertCancelBtn');
    
    titleEl.textContent = title;
    messageEl.textContent = message;
    
    // Remove old event listeners
    const newConfirmBtn = confirmBtn.cloneNode(true);
    const newCancelBtn = cancelBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
    cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
    
    // Add new event listeners
    newConfirmBtn.onclick = () => {
      this.closeModal(modal);
      if (onConfirm) onConfirm();
    };
    
    newCancelBtn.onclick = () => {
      this.closeModal(modal);
      if (onCancel) onCancel();
    };
    
    this.openModal(modal);
  },
  
  // Edit transaction function
  editTransaction(id) {
    const transactions = DataStore.getTransactions();
    const transaction = transactions.find(t => t.id == id);
    if (!transaction) return;
    
    // Show custom prompt for editing
    const currentNotes = transaction.notes || '';
    const currentAmount = transaction.amount;
    
    // Create edit form in modal
    const editHtml = `
      <div style="text-align: right;">
        <div style="margin-bottom: 1rem;">
          <label style="display: block; margin-bottom: 0.5rem;">الملاحظات:</label>
          <textarea id="editNotes" style="width: 100%; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: 4px;" rows="3">${currentNotes}</textarea>
        </div>
        <div style="margin-bottom: 1rem;">
          <label style="display: block; margin-bottom: 0.5rem;">المبلغ:</label>
          <input type="number" id="editAmount" value="${currentAmount}" step="0.01" min="0" style="width: 100%; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: 4px;" />
        </div>
      </div>
    `;
    
    document.getElementById('alertMessage').innerHTML = editHtml;
    
    this.showCustomAlert(
      'تعديل المعاملة',
      '', // Message is set via innerHTML above
      () => {
        const newNotes = document.getElementById('editNotes').value;
        const newAmount = parseFloat(document.getElementById('editAmount').value);
        
        if (newAmount > 0) {
          transaction.notes = newNotes;
          transaction.amount = newAmount;
          DataStore.updateTransaction(transaction);
          this.render();
          this.showToast('تم تعديل المعاملة بنجاح', 'success');
        }
      }
    );
  },
  
  // Export backup to CSV
  exportBackup() {
    try {
      const transactions = DataStore.getTransactions();
      const debts = DataStore.getDebts();
      const settings = DataStore.getSettings();
      
      // Create CSV content
      let csvContent = 'data:text/csv;charset=utf-8,';
      
      // Add BOM for UTF-8 support
      csvContent = '\uFEFF' + csvContent;
      
      // Settings section
      csvContent += 'SETTINGS\n';
      csvContent += 'Type,Personal%,Expenses%,Investments%,DarkMode\n';
      csvContent += `Allocation,${settings.allocation.personal},${settings.allocation.expenses},${settings.allocation.investments},${settings.darkMode}\n`;
      csvContent += '\n';
      
      // Transactions section
      csvContent += 'TRANSACTIONS\n';
      csvContent += 'ID,Type,Amount,Category,ExpenseType,Notes,Date\n';
      transactions.forEach(t => {
        const notes = (t.notes || '').replace(/,/g, ';').replace(/\n/g, ' ');
        csvContent += `${t.id},${t.type},${t.amount},${t.category || ''},${t.expenseType || ''},${notes},${t.date}\n`;
      });
      csvContent += '\n';
      
      // Debts section
      csvContent += 'DEBTS\n';
      csvContent += 'ID,Amount,DebtorName,DueDate,IsPaid,Reminder,DateAdded\n';
      debts.forEach(d => {
        const name = d.debtorName.replace(/,/g, ';');
        csvContent += `${d.id},${d.amount},${name},${d.dueDate},${d.isPaid},${d.reminder},${d.dateAdded}\n`;
      });
      
      // Create download link
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `wallet_backup_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      this.showToast('تم تصدير النسخة الاحتياطية بنجاح', 'success');
    } catch (error) {
      console.error('Export error:', error);
      this.showToast('حدث خطأ أثناء تصدير النسخة الاحتياطية', 'error');
    }
  },
  
  // Import backup from CSV
  importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target.result;
        const lines = content.split('\n').map(line => line.trim()).filter(line => line);
        
        let section = '';
        let settings = null;
        const transactions = [];
        const debts = [];
        
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          
          if (line === 'SETTINGS') {
            section = 'settings';
            i++; // Skip header
            continue;
          } else if (line === 'TRANSACTIONS') {
            section = 'transactions';
            i++; // Skip header
            continue;
          } else if (line === 'DEBTS') {
            section = 'debts';
            i++; // Skip header
            continue;
          }
          
          const values = line.split(',').map(v => v.trim());
          
          if (section === 'settings' && values[0] === 'Allocation') {
            settings = {
              allocation: {
                personal: parseFloat(values[1]) || 50,
                expenses: parseFloat(values[2]) || 30,
                investments: parseFloat(values[3]) || 20
              },
              darkMode: values[4] === 'true'
            };
          } else if (section === 'transactions' && values.length >= 7) {
            transactions.push({
              id: parseInt(values[0]) || Date.now() + Math.random(),
              type: values[1],
              amount: parseFloat(values[2]),
              category: values[3] || null,
              expenseType: values[4] || null,
              notes: values[5].replace(/;/g, ','),
              date: values[6]
            });
          } else if (section === 'debts' && values.length >= 7) {
            debts.push({
              id: parseInt(values[0]) || Date.now() + Math.random(),
              amount: parseFloat(values[1]),
              debtorName: values[2].replace(/;/g, ','),
              dueDate: values[3],
              isPaid: values[4] === 'true',
              reminder: values[5] === 'true',
              dateAdded: values[6]
            });
          }
        }
        
        // Ask for confirmation
        const confirmMsg = `سيتم استيراد:\n- ${transactions.length} معاملة\n- ${debts.length} دين\n- الإعدادات\n\nهذا سيستبدل جميع البيانات الحالية. هل تريد المتابعة؟`;
        
        this.showCustomAlert(
          'تأكيد الاستيراد',
          confirmMsg,
          () => {
            // Clear existing data
            localStorage.removeItem('mw_transactions');
            localStorage.removeItem('mw_debts');
            localStorage.removeItem('mw_settings');
            
            // Import new data
            if (settings) DataStore.saveSettings(settings);
            transactions.forEach(t => DataStore.saveTransaction(t));
            debts.forEach(d => DataStore.saveDebt(d));
            
            // Refresh UI
            this.render();
            this.showToast('تم استيراد النسخة الاحتياطية بنجاح', 'success');
          }
        );
        
      } catch (error) {
        console.error('Import error:', error);
        this.showToast('حدث خطأ أثناء استيراد النسخة الاحتياطية', 'error');
      }
    };
    
    reader.readAsText(file, 'UTF-8');
    // Reset file input
    event.target.value = '';
  },
  
  // Edit debt function  
  editDebt(id) {
    const debts = DataStore.getDebts();
    const debt = debts.find(d => d.id == id);
    if (!debt) return;
    
    const currentAmount = debt.amount;
    const currentName = debt.debtorName;
    const currentDate = debt.dueDate;
    
    // Create edit form in modal
    const editHtml = `
      <div style="text-align: right;">
        <div style="margin-bottom: 1rem;">
          <label style="display: block; margin-bottom: 0.5rem;">اسم الدائن/المدين:</label>
          <input type="text" id="editDebtorName" value="${currentName}" style="width: 100%; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: 4px;" />
        </div>
        <div style="margin-bottom: 1rem;">
          <label style="display: block; margin-bottom: 0.5rem;">المبلغ:</label>
          <input type="number" id="editDebtAmount" value="${currentAmount}" step="0.01" min="0" style="width: 100%; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: 4px;" />
        </div>
        <div style="margin-bottom: 1rem;">
          <label style="display: block; margin-bottom: 0.5rem;">تاريخ الاستحقاق:</label>
          <input type="date" id="editDueDate" value="${currentDate}" style="width: 100%; padding: 0.5rem; border: 1px solid var(--clr-border); border-radius: 4px;" />
        </div>
      </div>
    `;
    
    document.getElementById('alertMessage').innerHTML = editHtml;
    
    this.showCustomAlert(
      'تعديل الدين',
      '', // Message is set via innerHTML above
      () => {
        const newName = document.getElementById('editDebtorName').value;
        const newAmount = parseFloat(document.getElementById('editDebtAmount').value);
        const newDate = document.getElementById('editDueDate').value;
        
        if (newName && newAmount > 0 && newDate) {
          debt.debtorName = newName;
          debt.amount = newAmount;
          debt.dueDate = newDate;
          DataStore.updateDebt(debt);
          this.render();
          this.showToast('تم تعديل الدين بنجاح', 'success');
        }
      }
    );
  }
};
