const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Product methods
  getProducts: () => ipcRenderer.invoke('get-products'),
  addProduct: (product) => ipcRenderer.invoke('add-product', product),
  updateProduct: (id, product) => ipcRenderer.invoke('update-product', id, product),
  deleteProduct: (id) => ipcRenderer.invoke('delete-product', id),
  
  // Transaction methods
  saveTransaction: (transaction) => ipcRenderer.invoke('save-transaction', transaction),
  getTransactions: () => ipcRenderer.invoke('get-transactions'),
  getTransactionDetails: (transactionId) => ipcRenderer.invoke('get-transaction-details', transactionId),
  
  // Report methods
  getDailySales: (date) => ipcRenderer.invoke('get-daily-sales', date),
  getSalesReport: (startDate, endDate) => ipcRenderer.invoke('get-sales-report', startDate, endDate)
});
