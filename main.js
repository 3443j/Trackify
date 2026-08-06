const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const Database = require('./database');

let mainWindow;
let db;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    title: 'POS System'
  });

  mainWindow.loadFile('index.html');
  
  mainWindow.on('closed', () => {
    mainWindow = null;
    if (db) {
      db.close();
    }
  });
}

app.whenReady().then(() => {
  db = new Database();
  db.initialize();
  createWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC Handlers for Product Management
ipcMain.handle('get-products', async () => {
  return db.getProducts();
});

ipcMain.handle('add-product', async (event, product) => {
  return db.addProduct(product);
});

ipcMain.handle('update-product', async (event, id, product) => {
  return db.updateProduct(id, product);
});

ipcMain.handle('delete-product', async (event, id) => {
  return db.deleteProduct(id);
});

// IPC Handlers for Cart/Transaction
ipcMain.handle('save-transaction', async (event, transaction) => {
  return db.saveTransaction(transaction);
});

ipcMain.handle('get-transactions', async () => {
  return db.getTransactions();
});

ipcMain.handle('get-transaction-details', async (event, transactionId) => {
  return db.getTransactionDetails(transactionId);
});

// IPC Handlers for Reports
ipcMain.handle('get-daily-sales', async (event, date) => {
  return db.getDailySales(date);
});

ipcMain.handle('get-sales-report', async (event, startDate, endDate) => {
  return db.getSalesReport(startDate, endDate);
});
