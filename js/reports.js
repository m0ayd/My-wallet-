/* -------------------------
   Charts & Reports
------------------------- */
const Reports = {
  charts: {},

  init() {
    // This will be called from UI.js to render the main chart
  },

  _destroyChart(chartId) {
    if (this.charts[chartId]) {
      this.charts[chartId].destroy();
      delete this.charts[chartId];
    }
  },

  /**
   * Renders the main donut chart on the dashboard.
   * @param {Function} onSegmentClick - Callback function to execute when a chart segment is clicked.
   */
  renderMainBalanceChart(onSegmentClick) {
    this._destroyChart('mainBalance');
    const ctx = document.getElementById("mainBalanceChart")?.getContext("2d");
    if (!ctx) return;

    const transactions = DataStore.getTransactions();
    const settings = DataStore.getSettings();

    const totalIncome = transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const personalAlloc = (totalIncome * settings.allocation.personal) / 100;
    const expensesAlloc = (totalIncome * settings.allocation.expenses) / 100;
    const investmentsAlloc = (totalIncome * settings.allocation.investments) / 100;
    
    // Calculate spent amounts by expense type
    const personalSpent = transactions
      .filter(t => t.type === 'expense' && t.expenseType === 'personal')
      .reduce((sum, t) => sum + t.amount, 0);
    const expensesSpent = transactions
      .filter(t => t.type === 'expense' && t.expenseType === 'expenses')
      .reduce((sum, t) => sum + t.amount, 0);
    const investmentSpent = transactions
      .filter(t => t.type === 'expense' && t.expenseType === 'investment')
      .reduce((sum, t) => sum + t.amount, 0);
    
    // Calculate remaining amounts (show 0 if negative)
    const personalRemaining = Math.max(0, personalAlloc - personalSpent);
    const expensesRemaining = Math.max(0, expensesAlloc - expensesSpent);
    const investmentsRemaining = Math.max(0, investmentsAlloc - investmentSpent);

    // Data for the chart - shows what's left in each allocation
    const data = [personalRemaining, expensesRemaining, investmentsRemaining];
    
    // Fallback if all values are zero to prevent chart error
    if (data.every(item => item === 0)) {
        data.push(1); // Add a placeholder value
    }

    this.charts.mainBalance = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["شخصي", "مصروفات", "استثمارات"],
        datasets: [{
          data: data,
          backgroundColor: [
            'rgba(99, 102, 241, 0.8)',
            'rgba(251, 146, 60, 0.8)', 
            'rgba(34, 197, 94, 0.8)'
          ],
          borderColor: [
            'rgba(99, 102, 241, 1)',
            'rgba(251, 146, 60, 1)',
            'rgba(34, 197, 94, 1)'
          ],
          borderWidth: 2,
          hoverOffset: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "70%",
        plugins: {
          legend: { display: false },
          tooltip: {
            rtl: true,
            textDirection: 'rtl',
            callbacks: {
              label: function(context) {
                let label = context.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed !== null) {
                  label += context.parsed.toFixed(2) + ' SDG';
                }
                return label;
              }
            }
          },
          datalabels: {
            display: false
          }
        },
        onClick: (event, elements) => {
            if (elements.length > 0) {
                const clickedIndex = elements[0].index;
                const label = this.charts.mainBalance.data.labels[clickedIndex];
                if (onSegmentClick) {
                    onSegmentClick(label);
                }
            }
        }
      },
    });
  },
  
  /**
   * Renders the charts specifically for the Reports tab.
   * @param {Date|null} from - The start date for filtering.
   * @param {Date|null} to - The end date for filtering.
   * @param {number|string} daysFilter - Number of days to filter or 'all' for all data
   */
  renderReportCharts(from = null, to = null, daysFilter = 1) {
    this._destroyChart('balance');
    this._destroyChart('incomeVsExpense');

    const balanceCtx = document.getElementById("balanceChart")?.getContext("2d");
    const incomeVsExpenseCtx = document.getElementById("incomeVsExpenseChart")?.getContext("2d");
    if (!balanceCtx || !incomeVsExpenseCtx) return;
    
    let transactions = DataStore.getTransactions();
    if (from) transactions = transactions.filter((t) => new Date(t.date) >= from);
    if (to) transactions = transactions.filter((t) => new Date(t.date) <= to);

    // Balance Over Time (Line Chart)
    const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));
    let balance = 0;
    const balanceData = [];
    const labels = [];
    
    // Add initial point if there are transactions
    if (sorted.length > 0) {
      balanceData.push(0);
      labels.push('البداية');
    }
    
    sorted.forEach(t => {
        balance += t.type === "income" ? t.amount : -t.amount;
        balanceData.push(balance);
        labels.push(new Date(t.date).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }));
    });
    
    this.charts.balance = new Chart(balanceCtx, {
      type: "line",
      data: {
          labels: labels,
          datasets: [{
              label: "الرصيد",
              data: balanceData,
              borderColor: 'rgba(99, 102, 241, 1)',
              backgroundColor: 'rgba(99, 102, 241, 0.1)',
              fill: true,
              tension: 0.2,
              pointRadius: 5,
              pointBackgroundColor: 'rgba(99, 102, 241, 1)',
              pointBorderColor: '#fff',
              pointBorderWidth: 2,
              pointHoverRadius: 7,
              pointHoverBackgroundColor: 'rgba(99, 102, 241, 1)',
              pointHoverBorderColor: '#fff',
              pointHoverBorderWidth: 2,
          }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 2,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              font: {
                family: 'Tajawal',
                size: 11
              },
              padding: 10
            }
          },
          tooltip: {
            rtl: true,
            textDirection: 'rtl',
            bodyFont: {
              size: 11
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              font: {
                family: 'Tajawal',
                size: 10
              }
            },
            grid: {
              display: true,
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            ticks: {
              font: {
                family: 'Tajawal',
                size: 10
              },
              maxRotation: 45,
              minRotation: 0
            },
            grid: {
              display: false
            }
          }
        }
      }
    });

    // Income vs Expense Chart with time filter
    let filteredTransactions = [...transactions];
    
    // Apply time filter
    if (daysFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      filterDate.setDate(now.getDate() - parseInt(daysFilter));
      filterDate.setHours(0, 0, 0, 0);
      
      filteredTransactions = transactions.filter(t => {
        const tDate = new Date(t.date);
        return tDate >= filterDate;
      });
    }
    
    // Prepare data based on filter
    let chartLabels = [];
    let incomeData = [];
    let expenseData = [];
    
    if (daysFilter === 1) {
      // Show individual transactions for today
      const todayTransactions = filteredTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));
      
      todayTransactions.forEach((t, index) => {
        const time = new Date(t.date).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        chartLabels.push(time);
        
        if (t.type === 'income') {
          incomeData.push(t.amount);
          expenseData.push(0);
        } else {
          incomeData.push(0);
          expenseData.push(t.amount);
        }
      });
      
      if (chartLabels.length === 0) {
        chartLabels = ['لا توجد معاملات'];
        incomeData = [0];
        expenseData = [0];
      }
    } else if (daysFilter === 7) {
      // Show daily totals for last 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric' });
        chartLabels.push(dateStr);
        
        const dayTransactions = filteredTransactions.filter(t => {
          const tDate = new Date(t.date);
          return tDate.toDateString() === date.toDateString();
        });
        
        const dayIncome = dayTransactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
        const dayExpense = dayTransactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
        
        incomeData.push(dayIncome);
        expenseData.push(dayExpense);
      }
    } else {
      // Show aggregated data by month or week
      const groupedData = {};
      
      filteredTransactions.forEach((t) => {
        let key;
        if (daysFilter === 30) {
          // Group by week
          const date = new Date(t.date);
          const weekNum = Math.floor((new Date() - date) / (7 * 24 * 60 * 60 * 1000));
          key = `الأسبوع ${weekNum + 1}`;
        } else {
          // Group by month
          key = new Date(t.date).toLocaleDateString("ar-EG", { year: "numeric", month: "long" });
        }
        
        if (!groupedData[key]) {
          groupedData[key] = { income: 0, expense: 0 };
        }
        
        if (t.type === "income") {
          groupedData[key].income += t.amount;
        } else {
          groupedData[key].expense += t.amount;
        }
      });
      
      Object.keys(groupedData).forEach(key => {
        chartLabels.push(key);
        incomeData.push(groupedData[key].income);
        expenseData.push(groupedData[key].expense);
      });
    }
    
    this.charts.incomeVsExpense = new Chart(incomeVsExpenseCtx, {
      type: "bar",
      data: {
        labels: chartLabels,
        datasets: [
          { 
            label: "الدخل", 
            data: incomeData, 
            backgroundColor: 'rgba(34, 197, 94, 0.8)',
            borderColor: 'rgba(34, 197, 94, 1)',
            borderWidth: 1,
            barThickness: daysFilter === 1 ? 20 : 30,
            maxBarThickness: daysFilter === 1 ? 25 : 40
          },
          { 
            label: "المصاريف", 
            data: expenseData, 
            backgroundColor: 'rgba(239, 68, 68, 0.8)',
            borderColor: 'rgba(239, 68, 68, 1)',
            borderWidth: 1,
            barThickness: daysFilter === 1 ? 20 : 30,
            maxBarThickness: daysFilter === 1 ? 25 : 40
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        aspectRatio: 2,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              font: {
                family: 'Tajawal',
                size: 11
              },
              padding: 10
            }
          },
          tooltip: {
            rtl: true,
            textDirection: 'rtl',
            bodyFont: {
              size: 11
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              font: {
                family: 'Tajawal',
                size: 10
              }
            },
            grid: {
              display: true,
              color: 'rgba(0, 0, 0, 0.05)'
            }
          },
          x: {
            ticks: {
              font: {
                family: 'Tajawal',
                size: 10
              },
              maxRotation: 45,
              minRotation: 0
            },
            grid: {
              display: false
            }
          }
        }
      }
    });
  },
  
  /**
   * Exports filtered data to a professional PDF document.
   * @param {Date|null} from - The start date for filtering.
   * @param {Date|null} to - The end date for filtering.
   */
  exportToPdf(from = null, to = null) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });
    
    // Add custom font for Arabic support
    doc.addFont('https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf', 'Roboto', 'normal');
    
    // Add title in both languages
    doc.setFontSize(20);
    doc.text("تقرير المحفظة | Wallet Report", 105, 20, { align: "center" });
    
    // Add date range
    doc.setFontSize(12);
    const dateRange = `من: ${from ? from.toLocaleDateString('ar-EG') : 'البداية'} - إلى: ${to ? to.toLocaleDateString('ar-EG') : 'اليوم'}`;
    const dateRangeEn = `From: ${from ? from.toLocaleDateString('en-US') : 'Beginning'} - To: ${to ? to.toLocaleDateString('en-US') : 'Today'}`;
    doc.text(dateRange, 105, 30, { align: "center" });
    doc.text(dateRangeEn, 105, 37, { align: "center" });
    
    // Get filtered transactions
    let transactions = DataStore.getTransactions();
    if (from) transactions = transactions.filter((t) => new Date(t.date) >= from);
    if (to) transactions = transactions.filter((t) => new Date(t.date) <= to);
    
    // Calculate totals
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const netBalance = totalIncome - totalExpenses;
    
    // Get settings for allocations
    const settings = DataStore.getSettings();
    const personalAlloc = (totalIncome * settings.allocation.personal) / 100;
    const expensesAlloc = (totalIncome * settings.allocation.expenses) / 100;
    const investmentsAlloc = (totalIncome * settings.allocation.investments) / 100;
    
    // Add summary section in both languages
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text("الملخص | Summary", 20, 55);
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    
    // Summary data
    const summaryY = 65;
    doc.text(`إجمالي الدخل | Total Income: ${totalIncome.toFixed(2)} SDG`, 20, summaryY);
    doc.text(`إجمالي المصروفات | Total Expenses: ${totalExpenses.toFixed(2)} SDG`, 20, summaryY + 7);
    doc.text(`صافي الرصيد | Net Balance: ${netBalance.toFixed(2)} SDG`, 20, summaryY + 14);
    
    // Add allocations
    doc.text(`شخصي | Personal: ${personalAlloc.toFixed(2)} SDG (${settings.allocation.personal}%)`, 20, summaryY + 21);
    doc.text(`مصروفات | Expenses: ${expensesAlloc.toFixed(2)} SDG (${settings.allocation.expenses}%)`, 20, summaryY + 28);
    doc.text(`استثمارات | Investments: ${investmentsAlloc.toFixed(2)} SDG (${settings.allocation.investments}%)`, 20, summaryY + 35);
    
    // Prepare table data
    const tableData = transactions.map(t => {
      const categoryLabels = {
        food: 'Food',
        transport: 'Transport',
        housing: 'Housing',
        health: 'Health',
        entertainment: 'Entertainment',
        other: 'Other'
      };
      
      return [
        new Date(t.date).toLocaleDateString('en-US'),
        t.notes || 'Transaction',
        t.type === 'income' ? 'Income' : 'Expense',
        t.category && t.type === 'expense' ? (categoryLabels[t.category] || t.category) : '-',
        t.amount.toFixed(2) + ' SDG'
      ];
    });
    
    // Add transactions table
    if (tableData.length > 0) {
      doc.autoTable({
        head: [["التاريخ | Date", "الوصف | Description", "النوع | Type", "الفئة | Category", "المبلغ | Amount"]],
        body: tableData,
        startY: 110,
        styles: { 
          font: 'helvetica',
          fontSize: 9,
          cellPadding: 3,
          halign: 'left',
          lineColor: [200, 200, 200],
          lineWidth: 0.1
        },
        headStyles: { 
          fillColor: [99, 102, 241],
          textColor: [255, 255, 255],
          fontSize: 10,
          fontStyle: 'bold'
        },
        alternateRowStyles: {
          fillColor: [245, 245, 250]
        },
        margin: { left: 15, right: 15 },
        tableWidth: 'auto'
      });
    } else {
      doc.text("No transactions found", 105, 120, { align: "center" });
    }
    
    // Add footer
    const pageHeight = doc.internal.pageSize.height;
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Generated on ${new Date().toLocaleDateString('en-US')} - ${new Date().toLocaleTimeString('en-US')}`, 105, pageHeight - 10, { align: 'center' });
    
    // Save the PDF
    doc.save(`Wallet_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  }
};
