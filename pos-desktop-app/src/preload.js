const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // Authentication
    login: (username, password) => ipcRenderer.invoke('login', username, password),
    signup: (username, password, fullName, email, role) => 
        ipcRenderer.invoke('signup', username, password, fullName, email, role),
    
    // Products
    getProducts: () => ipcRenderer.invoke('getProducts'),
    searchProducts: (query) => ipcRenderer.invoke('searchProducts', query),
    addProduct: (product, userId) => ipcRenderer.invoke('addProduct', product, userId),
    updateProduct: (id, product, userId) => ipcRenderer.invoke('updateProduct', id, product, userId),
    deleteProduct: (id, userId) => ipcRenderer.invoke('deleteProduct', id, userId),
    getLowStockProducts: () => ipcRenderer.invoke('getLowStockProducts'),
    
    // Categories
    getCategories: () => ipcRenderer.invoke('getCategories'),
    addCategory: (category, userId) => ipcRenderer.invoke('addCategory', category, userId),
    
    // Customers
    getCustomers: () => ipcRenderer.invoke('getCustomers'),
    addCustomer: (customer, userId) => ipcRenderer.invoke('addCustomer', customer, userId),
    updateCustomer: (id, customer, userId) => ipcRenderer.invoke('updateCustomer', id, customer, userId),
    
    // Sales
    createSale: (saleData, userId) => ipcRenderer.invoke('createSale', saleData, userId),
    getSales: (startDate, endDate) => ipcRenderer.invoke('getSales', startDate, endDate),
    getSaleDetails: (saleId) => ipcRenderer.invoke('getSaleDetails', saleId),
    
    // Returns
    createReturn: (returnData, userId) => ipcRenderer.invoke('createReturn', returnData, userId),
    
    // Held Sales
    holdSale: (cartData, customerId, notes, userId) => 
        ipcRenderer.invoke('holdSale', cartData, customerId, notes, userId),
    getHeldSales: (userId) => ipcRenderer.invoke('getHeldSales', userId),
    resumeSale: (id, userId) => ipcRenderer.invoke('resumeSale', id, userId),
    deleteHeldSale: (id, userId) => ipcRenderer.invoke('deleteHeldSale', id, userId),
    
    // Reports
    getSalesReport: (startDate, endDate) => ipcRenderer.invoke('getSalesReport', startDate, endDate),
    getTopProducts: (startDate, endDate, limit) => 
        ipcRenderer.invoke('getTopProducts', startDate, endDate, limit),
    
    // Audit Log
    getAuditLog: (startDate, endDate) => ipcRenderer.invoke('getAuditLog', startDate, endDate),
    
    // Export
    exportReceiptPDF: (saleData) => ipcRenderer.invoke('exportReceiptPDF', saleData),
    exportDataCSV: (dataType, data) => ipcRenderer.invoke('exportDataCSV', dataType, data),
    
    // Cash Sessions
    openCashSession: (userId, openingBalance) => 
        ipcRenderer.invoke('openCashSession', userId, openingBalance),
    closeCashSession: (sessionId, closingBalance, userId) => 
        ipcRenderer.invoke('closeCashSession', sessionId, closingBalance, userId),
    getOpenCashSession: (userId) => ipcRenderer.invoke('getOpenCashSession', userId),
    
    // Print
    printReceipt: (saleData) => ipcRenderer.invoke('printReceipt', saleData),
    
    // Platform info
    platform: process.platform
});
