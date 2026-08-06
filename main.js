const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const Database = require('./database');
const AuthService = require('./services/auth');
const ProductService = require('./services/product');
const SalesService = require('./services/sales');
const CustomerService = require('./services/customer');
const ReportService = require('./services/report');
const ReceiptPrinter = require('./services/receipt');

let mainWindow;
let db;
let authService;
let productService;
let salesService;
let customerService;
let reportService;
let receiptPrinter;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'assets/icon.png'),
    title: 'Offline POS System',
    minWidth: 1200,
    minHeight: 700
  });

  mainWindow.loadFile('index.html');
  
  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Initialize database and services
  const dbPath = path.join(app.getPath('userData'), 'pos_database.db');
  db = new Database(dbPath);
  db.initialize();

  authService = new AuthService(db);
  productService = new ProductService(db);
  salesService = new SalesService(db);
  customerService = new CustomerService(db);
  reportService = new ReportService(db);
  receiptPrinter = new ReceiptPrinter();

  createWindow();

  // Setup IPC handlers
  setupIPCHandlers();
});

function setupIPCHandlers() {
  // Authentication
  ipcMain.handle('auth:signup', async (event, userData) => {
    try {
      const result = await authService.signup(userData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('auth:login', async (event, credentials) => {
    try {
      const result = await authService.login(credentials);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('auth:logout', async () => {
    authService.logout();
    return { success: true };
  });

  ipcMain.handle('auth:getCurrentUser', () => {
    return authService.getCurrentUser();
  });

  // Products
  ipcMain.handle('products:getAll', async () => {
    try {
      const products = await productService.getAll();
      return { success: true, data: products };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('products:getById', async (event, id) => {
    try {
      const product = await productService.getById(id);
      return { success: true, data: product };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('products:create', async (event, productData) => {
    try {
      const result = await productService.create(productData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('products:update', async (event, id, productData) => {
    try {
      const result = await productService.update(id, productData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('products:delete', async (event, id) => {
    try {
      const result = await productService.delete(id);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('products:search', async (event, query) => {
    try {
      const results = await productService.search(query);
      return { success: true, data: results };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('products:checkLowStock', async () => {
    try {
      const lowStockProducts = await productService.getLowStock(10);
      return { success: true, data: lowStockProducts };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Customers
  ipcMain.handle('customers:getAll', async () => {
    try {
      const customers = await customerService.getAll();
      return { success: true, data: customers };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('customers:create', async (event, customerData) => {
    try {
      const result = await customerService.create(customerData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('customers:update', async (event, id, customerData) => {
    try {
      const result = await customerService.update(id, customerData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('customers:search', async (event, query) => {
    try {
      const results = await customerService.search(query);
      return { success: true, data: results };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Sales
  ipcMain.handle('sales:create', async (event, saleData) => {
    try {
      const result = await salesService.create(saleData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('sales:getAll', async () => {
    try {
      const sales = await salesService.getAll();
      return { success: true, data: sales };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('sales:getById', async (event, id) => {
    try {
      const sale = await salesService.getById(id);
      return { success: true, data: sale };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('sales:getByDateRange', async (event, startDate, endDate) => {
    try {
      const sales = await salesService.getByDateRange(startDate, endDate);
      return { success: true, data: sales };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('sales:hold', async (event, saleData) => {
    try {
      const result = await salesService.hold(saleData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('sales:resume', async (event, id) => {
    try {
      const result = await salesService.resume(id);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('sales:getHeld', async () => {
    try {
      const heldSales = await salesService.getHeld();
      return { success: true, data: heldSales };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Returns
  ipcMain.handle('returns:create', async (event, returnData) => {
    try {
      const result = await salesService.createReturn(returnData);
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('returns:getAll', async () => {
    try {
      const returns = await salesService.getReturns();
      return { success: true, data: returns };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Reports
  ipcMain.handle('reports:getDailySales', async (event, date) => {
    try {
      const report = await reportService.getDailySales(date);
      return { success: true, data: report };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('reports:getMonthlySales', async (event, month, year) => {
    try {
      const report = await reportService.getMonthlySales(month, year);
      return { success: true, data: report };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('reports:getProductPerformance', async (event, startDate, endDate) => {
    try {
      const report = await reportService.getProductPerformance(startDate, endDate);
      return { success: true, data: report };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('reports:getCashierPerformance', async (event, startDate, endDate) => {
    try {
      const report = await reportService.getCashierPerformance(startDate, endDate);
      return { success: true, data: report };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Audit Log
  ipcMain.handle('audit:getAll', async () => {
    try {
      const logs = await db.getAuditLogs();
      return { success: true, data: logs };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('audit:export', async () => {
    try {
      const logs = await db.getAuditLogs();
      const csvContent = logs.map(log => 
        `${log.timestamp},${log.action},${log.user_id},${log.details}`
      ).join('\n');
      
      const filePath = dialog.showSaveDialogSync(mainWindow, {
        title: 'Export Audit Logs',
        filters: [{ name: 'CSV Files', extensions: ['csv'] }],
        defaultPath: 'audit_logs.csv'
      });

      if (filePath) {
        fs.writeFileSync(filePath, csvContent);
        return { success: true, data: filePath };
      }
      return { success: false, error: 'No file selected' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // Receipt
  ipcMain.handle('receipt:print', async (event, saleId) => {
    try {
      const sale = await salesService.getById(saleId);
      const pdfPath = await receiptPrinter.generateReceipt(sale);
      receiptPrinter.print(pdfPath);
      return { success: true, data: pdfPath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('receipt:generatePDF', async (event, saleId) => {
    try {
      const sale = await salesService.getById(saleId);
      const pdfPath = await receiptPrinter.generateReceipt(sale);
      
      const savePath = dialog.showSaveDialogSync(mainWindow, {
        title: 'Save Receipt',
        filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
        defaultPath: `receipt_${saleId}.pdf`
      });

      if (savePath) {
        fs.copyFileSync(pdfPath, savePath);
        return { success: true, data: savePath };
      }
      return { success: false, error: 'No file selected' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  ipcMain.handle('receipt:reprint', async (event, saleId) => {
    try {
      const sale = await salesService.getById(saleId);
      const pdfPath = await receiptPrinter.generateReceipt(sale, true);
      receiptPrinter.print(pdfPath);
      return { success: true, data: pdfPath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });

  // App info
  ipcMain.handle('app:getVersion', () => {
    return app.getVersion();
  });

  ipcMain.handle('app:getUserDataPath', () => {
    return app.getPath('userData');
  });
}

app.on('window-all-closed', () => {
  if (db) {
    db.close();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
