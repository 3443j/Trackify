const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Authentication
  signup: (userData) => ipcRenderer.invoke('auth:signup', userData),
  login: (credentials) => ipcRenderer.invoke('auth:login', credentials),
  logout: () => ipcRenderer.invoke('auth:logout'),
  getCurrentUser: () => ipcRenderer.invoke('auth:getCurrentUser'),

  // Products
  getProducts: () => ipcRenderer.invoke('products:getAll'),
  getProductById: (id) => ipcRenderer.invoke('products:getById', id),
  createProduct: (productData) => ipcRenderer.invoke('products:create', productData),
  updateProduct: (id, productData) => ipcRenderer.invoke('products:update', id, productData),
  deleteProduct: (id) => ipcRenderer.invoke('products:delete', id),
  searchProducts: (query) => ipcRenderer.invoke('products:search', query),
  checkLowStock: () => ipcRenderer.invoke('products:checkLowStock'),

  // Customers
  getCustomers: () => ipcRenderer.invoke('customers:getAll'),
  createCustomer: (customerData) => ipcRenderer.invoke('customers:create', customerData),
  updateCustomer: (id, customerData) => ipcRenderer.invoke('customers:update', id, customerData),
  searchCustomers: (query) => ipcRenderer.invoke('customers:search', query),

  // Sales
  createSale: (saleData) => ipcRenderer.invoke('sales:create', saleData),
  getSales: () => ipcRenderer.invoke('sales:getAll'),
  getSaleById: (id) => ipcRenderer.invoke('sales:getById', id),
  getSalesByDateRange: (startDate, endDate) => 
    ipcRenderer.invoke('sales:getByDateRange', startDate, endDate),
  holdSale: (saleData) => ipcRenderer.invoke('sales:hold', saleData),
  resumeSale: (id) => ipcRenderer.invoke('sales:resume', id),
  getHeldSales: () => ipcRenderer.invoke('sales:getHeld'),

  // Returns
  createReturn: (returnData) => ipcRenderer.invoke('returns:create', returnData),
  getReturns: () => ipcRenderer.invoke('returns:getAll'),

  // Reports
  getDailySales: (date) => ipcRenderer.invoke('reports:getDailySales', date),
  getMonthlySales: (month, year) => ipcRenderer.invoke('reports:getMonthlySales', month, year),
  getProductPerformance: (startDate, endDate) => 
    ipcRenderer.invoke('reports:getProductPerformance', startDate, endDate),
  getCashierPerformance: (startDate, endDate) => 
    ipcRenderer.invoke('reports:getCashierPerformance', startDate, endDate),

  // Audit Log
  getAuditLogs: () => ipcRenderer.invoke('audit:getAll'),
  exportAuditLogs: () => ipcRenderer.invoke('audit:export'),

  // Receipt
  printReceipt: (saleId) => ipcRenderer.invoke('receipt:print', saleId),
  generateReceiptPDF: (saleId) => ipcRenderer.invoke('receipt:generatePDF', saleId),
  reprintReceipt: (saleId) => ipcRenderer.invoke('receipt:reprint', saleId),

  // App Info
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  getUserDataPath: () => ipcRenderer.invoke('app:getUserDataPath'),

  // Platform info
  platform: process.platform
});
