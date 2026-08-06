const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

// Data file paths
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const SALES_FILE = path.join(DATA_DIR, 'sales.json');
const RETURNS_FILE = path.join(DATA_DIR, 'returns.json');
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');
const AUDIT_LOG_FILE = path.join(DATA_DIR, 'audit_log.json');
const HELD_SALES_FILE = path.join(DATA_DIR, 'held_sales.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR);
}

// Initialize data files if they don't exist
function initDataFile(filePath, defaultData) {
    if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2));
    }
}

initDataFile(USERS_FILE, []);
initDataFile(PRODUCTS_FILE, []);
initDataFile(SALES_FILE, []);
initDataFile(RETURNS_FILE, []);
initDataFile(CUSTOMERS_FILE, []);
initDataFile(AUDIT_LOG_FILE, []);
initDataFile(HELD_SALES_FILE, []);

// Helper functions
function readJSON(filePath) {
    try {
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
}

function writeJSON(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function logAudit(action, userId, details) {
    const auditLog = readJSON(AUDIT_LOG_FILE);
    auditLog.push({
        timestamp: new Date().toISOString(),
        action,
        userId,
        details
    });
    writeJSON(AUDIT_LOG_FILE, auditLog);
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        icon: path.join(__dirname, 'icon.png'),
        title: 'POS System'
    });

    mainWindow.loadFile('index.html');
    
    // Open DevTools in development
    // mainWindow.webContents.openDevTools();
}

app.whenReady().then(createWindow);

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

// IPC Handlers

// Authentication
ipcMain.handle('register-user', async (event, userData) => {
    const users = readJSON(USERS_FILE);
    
    if (users.find(u => u.username === userData.username)) {
        return { success: false, message: 'Username already exists' };
    }
    
    const newUser = {
        id: Date.now().toString(),
        username: userData.username,
        password: userData.password, // In production, hash this!
        role: userData.role || 'cashier',
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    writeJSON(USERS_FILE, users);
    logAudit('USER_REGISTERED', newUser.id, { username: newUser.username });
    
    return { success: true, user: newUser };
});

ipcMain.handle('login-user', async (event, username, password) => {
    const users = readJSON(USERS_FILE);
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        logAudit('USER_LOGIN', user.id, { username });
        return { success: true, user };
    }
    
    return { success: false, message: 'Invalid credentials' };
});

// Products
ipcMain.handle('get-products', async () => {
    return readJSON(PRODUCTS_FILE);
});

ipcMain.handle('add-product', async (event, product) => {
    const products = readJSON(PRODUCTS_FILE);
    const newProduct = {
        ...product,
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
    };
    products.push(newProduct);
    writeJSON(PRODUCTS_FILE, products);
    logAudit('PRODUCT_ADDED', event.sender.id, newProduct);
    return { success: true, product: newProduct };
});

ipcMain.handle('update-product', async (event, productId, updates) => {
    const products = readJSON(PRODUCTS_FILE);
    const index = products.findIndex(p => p.id === productId);
    
    if (index !== -1) {
        products[index] = { ...products[index], ...updates };
        writeJSON(PRODUCTS_FILE, products);
        logAudit('PRODUCT_UPDATED', event.sender.id, { productId, updates });
        return { success: true, product: products[index] };
    }
    
    return { success: false, message: 'Product not found' };
});

ipcMain.handle('delete-product', async (event, productId) => {
    const products = readJSON(PRODUCTS_FILE);
    const filtered = products.filter(p => p.id !== productId);
    
    if (filtered.length < products.length) {
        writeJSON(PRODUCTS_FILE, filtered);
        logAudit('PRODUCT_DELETED', event.sender.id, { productId });
        return { success: true };
    }
    
    return { success: false, message: 'Product not found' };
});

// Sales
ipcMain.handle('save-sale', async (event, sale) => {
    const sales = readJSON(SALES_FILE);
    const newSale = {
        ...sale,
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
    };
    sales.push(newSale);
    writeJSON(SALES_FILE, sales);
    
    // Update inventory
    const products = readJSON(PRODUCTS_FILE);
    sale.items.forEach(item => {
        const product = products.find(p => p.id === item.productId);
        if (product) {
            product.stock = Math.max(0, product.stock - item.quantity);
        }
    });
    writeJSON(PRODUCTS_FILE, products);
    
    logAudit('SALE_COMPLETED', event.sender.id, { saleId: newSale.id, total: sale.total });
    return { success: true, sale: newSale };
});

ipcMain.handle('get-sales', async () => {
    return readJSON(SALES_FILE);
});

// Returns
ipcMain.handle('process-return', async (event, returnData) => {
    const returns = readJSON(RETURNS_FILE);
    const sales = readJSON(SALES_FILE);
    
    // Find the original sale
    const originalSale = sales.find(s => s.id === returnData.saleId);
    if (!originalSale) {
        return { success: false, message: 'Original sale not found' };
    }
    
    // Check for void operation - mark entire sale as void
    if (returnData.returnType === 'void') {
        // Mark the sale as void in sales file
        const saleIndex = sales.findIndex(s => s.id === returnData.saleId);
        if (saleIndex !== -1) {
            sales[saleIndex].status = 'void';
            sales[saleIndex].voidedAt = new Date().toISOString();
            sales[saleIndex].voidReason = returnData.reason;
            writeJSON(SALES_FILE, sales);
        }
        
        // Restore ALL items from the original sale to inventory
        const products = readJSON(PRODUCTS_FILE);
        originalSale.items.forEach(item => {
            const product = products.find(p => p.id === item.productId);
            if (product) {
                product.stock += item.quantity;
            }
        });
        writeJSON(PRODUCTS_FILE, products);
    } else {
        // Regular refund/exchange/store_credit - only restore returned items
        const products = readJSON(PRODUCTS_FILE);
        returnData.items.forEach(item => {
            const product = products.find(p => p.id === item.productId);
            if (product) {
                product.stock += item.quantity;
            }
        });
        writeJSON(PRODUCTS_FILE, products);
    }
    
    // Create return record
    const newReturn = {
        ...returnData,
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        processedBy: event.sender.id
    };
    
    returns.push(newReturn);
    writeJSON(RETURNS_FILE, returns);
    
    logAudit('RETURN_PROCESSED', event.sender.id, { 
        returnId: newReturn.id, 
        saleId: returnData.saleId,
        returnType: returnData.returnType,
        refundAmount: returnData.refundAmount,
        reason: returnData.reason
    });
    
    return { success: true, return: newReturn };
});

ipcMain.handle('get-returns', async () => {
    return readJSON(RETURNS_FILE);
});

// Customers
ipcMain.handle('get-customers', async () => {
    return readJSON(CUSTOMERS_FILE);
});

ipcMain.handle('add-customer', async (event, customer) => {
    const customers = readJSON(CUSTOMERS_FILE);
    const newCustomer = {
        ...customer,
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
    };
    customers.push(newCustomer);
    writeJSON(CUSTOMERS_FILE, customers);
    logAudit('CUSTOMER_ADDED', event.sender.id, newCustomer);
    return { success: true, customer: newCustomer };
});

ipcMain.handle('update-customer', async (event, customerId, updates) => {
    const customers = readJSON(CUSTOMERS_FILE);
    const index = customers.findIndex(c => c.id === customerId);
    
    if (index !== -1) {
        customers[index] = { ...customers[index], ...updates };
        writeJSON(CUSTOMERS_FILE, customers);
        logAudit('CUSTOMER_UPDATED', event.sender.id, { customerId, updates });
        return { success: true, customer: customers[index] };
    }
    
    return { success: false, message: 'Customer not found' };
});

// Held Sales
ipcMain.handle('hold-sale', async (event, heldSale) => {
    const heldSales = readJSON(HELD_SALES_FILE);
    heldSales.push({
        ...heldSale,
        id: Date.now().toString(),
        heldAt: new Date().toISOString()
    });
    writeJSON(HELD_SALES_FILE, heldSales);
    logAudit('SALE_HELD', event.sender.id, { heldSaleId: heldSale.id });
    return { success: true };
});

ipcMain.handle('get-held-sales', async () => {
    return readJSON(HELD_SALES_FILE);
});

ipcMain.handle('resume-sale', async (event, heldSaleId) => {
    const heldSales = readJSON(HELD_SALES_FILE);
    const heldSale = heldSales.find(hs => hs.id === heldSaleId);
    
    if (heldSale) {
        const filtered = heldSales.filter(hs => hs.id !== heldSaleId);
        writeJSON(HELD_SALES_FILE, filtered);
        logAudit('SALE_RESUMED', event.sender.id, { heldSaleId });
        return { success: true, heldSale };
    }
    
    return { success: false, message: 'Held sale not found' };
});

// Audit Log
ipcMain.handle('get-audit-log', async () => {
    return readJSON(AUDIT_LOG_FILE);
});

// Export receipt to PDF
ipcMain.handle('export-receipt-pdf', async (event, receiptData) => {
    const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Save Receipt',
        defaultPath: `receipt_${receiptData.id}.pdf`,
        filters: [
            { name: 'PDF', extensions: ['pdf'] },
            { name: 'Word Document', extensions: ['docx'] }
        ]
    });
    
    if (!result.canceled && result.filePath) {
        // Generate HTML content for the receipt
        const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>Receipt ${receiptData.id}</title>
    <style>
        body { font-family: 'Courier New', monospace; padding: 20px; }
        .header { text-align: center; margin-bottom: 20px; }
        .item { display: flex; justify-content: space-between; margin: 5px 0; }
        .totals { border-top: 1px solid #000; margin-top: 10px; padding-top: 10px; }
    </style>
</head>
<body>
    <div class="header">
        <h2>POS System Receipt</h2>
        <p>Receipt ID: ${receiptData.id}</p>
        <p>Date: ${new Date(receiptData.createdAt).toLocaleString()}</p>
        <p>Cashier: ${receiptData.cashierName}</p>
    </div>
    <div class="items">
        ${receiptData.items.map(item => `
            <div class="item">
                <span>${item.name} x${item.quantity}</span>
                <span>$${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        `).join('')}
    </div>
    <div class="totals">
        <div class="item"><span>Subtotal:</span><span>$${receiptData.subtotal.toFixed(2)}</span></div>
        <div class="item"><span>Tax:</span><span>$${receiptData.tax.toFixed(2)}</span></div>
        <div class="item" style="font-weight:bold;"><span>Total:</span><span>$${receiptData.total.toFixed(2)}</span></div>
    </div>
    <p style="text-align:center;margin-top:20px;">Thank you for your purchase!</p>
</body>
</html>`;

        // Check file extension and save accordingly
        const filePath = result.filePath;
        const ext = filePath.split('.').pop().toLowerCase();
        
        if (ext === 'pdf') {
            // For PDF, we save as HTML which can be printed to PDF
            // In production, use a library like pdfkit or electron-pdf
            fs.writeFileSync(filePath.replace('.pdf', '.html'), htmlContent);
            // Also save JSON data for reference
            fs.writeFileSync(filePath.replace('.pdf', '.json'), JSON.stringify(receiptData, null, 2));
        } else if (ext === 'docx') {
            // For Word, save as HTML (Word can open HTML files)
            // In production, use a library like docx.js
            fs.writeFileSync(filePath.replace('.docx', '.html'), htmlContent);
            fs.writeFileSync(filePath.replace('.docx', '.json'), JSON.stringify(receiptData, null, 2));
        } else {
            // Default: save as JSON
            fs.writeFileSync(filePath + '.json', JSON.stringify(receiptData, null, 2));
        }
        
        return { success: true, path: filePath };
    }
    
    return { success: false, message: 'Export cancelled' };
});

// Get low stock products
ipcMain.handle('get-low-stock-products', async (event, threshold = 10) => {
    const products = readJSON(PRODUCTS_FILE);
    return products.filter(p => p.stock <= threshold);
});

// Print receipt (trigger system print dialog)
ipcMain.handle('print-receipt', async (event, receiptData) => {
    // This would integrate with actual printer in production
    logAudit('RECEIPT_PRINTED', event.sender.id, { saleId: receiptData.saleId });
    return { success: true };
});
