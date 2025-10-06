/* -------------------------
   Local Storage Manager
------------------------- */
const STORAGE_KEYS = {
  TRANSACTIONS: "mw_transactions",
  DEBTS: "mw_debts",
  SETTINGS: "mw_settings",
};

const DataStore = {
  /* Generic helpers */
  _read(key) {
    // Helper to read and parse JSON from localStorage
    try {
      return JSON.parse(localStorage.getItem(key) || "[]");
    } catch (e) {
      console.error(`Error reading from localStorage key "${key}":` , e);
      return [];
    }
  },
  _write(key, value) {
    // Helper to write a value to localStorage as a JSON string
    localStorage.setItem(key, JSON.stringify(value));
  },

  /* Transactions */
  getTransactions() {
    return this._read(STORAGE_KEYS.TRANSACTIONS);
  },
  saveTransaction(tx) {
    const list = this.getTransactions();
    // Add date property if not present
    if (!tx.date) tx.date = new Date().toISOString();
    list.unshift(tx); // Add to the beginning of the array
    this._write(STORAGE_KEYS.TRANSACTIONS, list);
  },
  deleteTransaction(id) {
    const list = this.getTransactions().filter((tx) => tx.id != id);
    this._write(STORAGE_KEYS.TRANSACTIONS, list);
  },
  updateTransaction(updated) {
    const list = this.getTransactions().map((tx) => (tx.id === updated.id ? updated : tx));
    this._write(STORAGE_KEYS.TRANSACTIONS, list);
  },

  /* Debts */
  getDebts() {
    return this._read(STORAGE_KEYS.DEBTS);
  },
  saveDebt(debt) {
    const list = this.getDebts();
    list.unshift(debt); // Add to the beginning of the array
    this._write(STORAGE_KEYS.DEBTS, list);
  },
  updateDebt(updated) {
    const list = this.getDebts().map((d) => (d.id === updated.id ? updated : d));
    this._write(STORAGE_KEYS.DEBTS, list);
  },
  deleteDebt(id) {
    const list = this.getDebts().filter((d) => d.id != id);
    this._write(STORAGE_KEYS.DEBTS, list);
  },
  payDebt(id) {
    const list = this.getDebts().map((d) => {
      if (d.id == id) {
        return { ...d, isPaid: true };
      }
      return d;
    });
    this._write(STORAGE_KEYS.DEBTS, list);
  },
  /**
   * NEW: Get debts that are due soon or overdue.
   * @returns {Array} A list of due debt objects.
   */
  getDueDebts() {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Set to start of today for accurate comparison

    // Get debts that are not paid and have a due date in the past
    return this.getDebts().filter(d => {
      const dueDate = new Date(d.dueDate);
      return !d.isPaid && dueDate <= today;
    });
  },

  /* Settings */
  getSettings() {
    // Default settings if none are found in localStorage
    const defaultSettings = {
      allocation: { personal: 50, expenses: 30, investments: 20 },
      darkMode: window.matchMedia('(prefers-color-scheme: dark)').matches, // Auto-detect dark mode
    };
    const storedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || "null");
    // Merge stored settings with defaults to ensure all keys exist
    return { ...defaultSettings, ...storedSettings };
  },
  saveSettings(settings) {
    this._write(STORAGE_KEYS.SETTINGS, settings);
  },
  
  /* Danger zone */
  deleteAll() {
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
  },
};
