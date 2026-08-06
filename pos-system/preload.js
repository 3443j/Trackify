const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // Authentication
    registerUser: (userData) => ipcRenderer.invoke('register-user', userData),
    loginUser: (username, password) => ipcRenderer.invoke('login-user', username, password),
    
    // Products
    getProducts: () => ipcRenderer.invoke('get-products'),
    addProduct: (product) => ipcRenderer.invoke('add-product', product),
    updateProduct: (productId, updates) => ipcRenderer.invoke('update-product', productId, updates),
    deleteProduct: (productId) => ipcRenderer.invoke('delete-product', productId),
    
    // Sales
    saveSale: (sale) => ipcRenderer.invoke('save-sale', sale),
    getSales: () => ipcRenderer.invoke('get-sales'),
    
    // Returns
    processReturn: (returnData) => ipcRenderer.invoke('process-return', returnData),
    getReturns: () => ipcRenderer.invoke('get-returns'),
    
    // Customers
    getCustomers: () => ipcRenderer.invoke('get-customers'),
    addCustomer: (customer) => ipcRenderer.invoke('add-customer', customer),
    updateCustomer: (customerId, updates) => ipcRenderer.invoke('update-customer', customerId, updates),
    
    // Held Sales
    holdSale: (heldSale) => ipcRenderer.invoke('hold-sale', heldSale),
    getHeldSales: () => ipcRenderer.invoke('get-held-sales'),
    resumeSale: (heldSaleId) => ipcRenderer.invoke('resume-sale', heldSaleId),
    
    // Audit Log
    getAuditLog: () => ipcRenderer.invoke('get-audit-log'),
    
    // Export/Print
    exportReceiptPDF: (receiptData) => ipcRenderer.invoke('export-receipt-pdf', receiptData),
    printReceipt: (receiptData) => ipcRenderer.invoke('print-receipt', receiptData),
    
    // Low Stock Alerts
    getLowStockProducts: (threshold) => ipcRenderer.invoke('get-low-stock-products', threshold)
});
