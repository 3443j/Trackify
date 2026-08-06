const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const PDFDocument = require('pdfkit');

let mainWindow;
let db;

// Get database path in user data directory for persistence
const userDataPath = app.getPath('userData');
const dbPath = path.join(userDataPath, 'pos_database.db');

function initDatabase() {
    db = new Database(dbPath);
    
    // Enable foreign keys
    db.pragma('foreign_keys = ON');
    
    // Users table
    db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'cashier',
            full_name TEXT,
            email TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            is_active INTEGER DEFAULT 1
        )
    `);
    
    // Customers table
    db.exec(`
        CREATE TABLE IF NOT EXISTS customers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT,
            phone TEXT,
            address TEXT,
            loyalty_points INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    // Categories table
    db.exec(`
        CREATE TABLE IF NOT EXISTS categories (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    
    // Products table
    db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT,
            sku TEXT UNIQUE,
            barcode TEXT,
            category_id TEXT,
            price REAL NOT NULL,
            cost_price REAL,
            stock_quantity INTEGER DEFAULT 0,
            min_stock_level INTEGER DEFAULT 5,
            unit TEXT,
            tax_rate REAL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (category_id) REFERENCES categories(id)
        )
    `);
    
    // Sales table
    db.exec(`
        CREATE TABLE IF NOT EXISTS sales (
            id TEXT PRIMARY KEY,
            invoice_number TEXT UNIQUE NOT NULL,
            customer_id TEXT,
            user_id TEXT NOT NULL,
            subtotal REAL NOT NULL,
            discount REAL DEFAULT 0,
            tax REAL DEFAULT 0,
            total REAL NOT NULL,
            payment_method TEXT NOT NULL,
            amount_paid REAL NOT NULL,
            change_amount REAL DEFAULT 0,
            status TEXT DEFAULT 'completed',
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (customer_id) REFERENCES customers(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);
    
    // Sale items table
    db.exec(`
        CREATE TABLE IF NOT EXISTS sale_items (
            id TEXT PRIMARY KEY,
            sale_id TEXT NOT NULL,
            product_id TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            price REAL NOT NULL,
            discount REAL DEFAULT 0,
            tax REAL DEFAULT 0,
            subtotal REAL NOT NULL,
            FOREIGN KEY (sale_id) REFERENCES sales(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
        )
    `);
    
    // Returns table
    db.exec(`
        CREATE TABLE IF NOT EXISTS returns (
            id TEXT PRIMARY KEY,
            return_number TEXT UNIQUE NOT NULL,
            sale_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            reason TEXT,
            total_refund REAL NOT NULL,
            status TEXT DEFAULT 'pending',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (sale_id) REFERENCES sales(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);
    
    // Return items table
    db.exec(`
        CREATE TABLE IF NOT EXISTS return_items (
            id TEXT PRIMARY KEY,
            return_id TEXT NOT NULL,
            sale_item_id TEXT NOT NULL,
            product_id TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            refund_amount REAL NOT NULL,
            FOREIGN KEY (return_id) REFERENCES returns(id),
            FOREIGN KEY (sale_item_id) REFERENCES sale_items(id),
            FOREIGN KEY (product_id) REFERENCES products(id)
        )
    `);
    
    // Held sales table
    db.exec(`
        CREATE TABLE IF NOT EXISTS held_sales (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            cart_data TEXT NOT NULL,
            customer_id TEXT,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);
    
    // Audit log table
    db.exec(`
        CREATE TABLE IF NOT EXISTS audit_log (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            action TEXT NOT NULL,
            table_name TEXT,
            record_id TEXT,
            old_value TEXT,
            new_value TEXT,
            ip_address TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);
    
    // Cash sessions table
    db.exec(`
        CREATE TABLE IF NOT EXISTS cash_sessions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            opening_balance REAL NOT NULL,
            closing_balance REAL,
            expected_balance REAL,
            status TEXT DEFAULT 'open',
            opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            closed_at DATETIME,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `);
    
    // Create default admin user if not exists
    const adminExists = db.prepare('SELECT COUNT(*) as count FROM users WHERE username = ?').get('admin');
    if (adminExists.count === 0) {
        const hashedPassword = bcrypt.hashSync('admin123', 10);
        db.prepare(`
            INSERT INTO users (id, username, password, role, full_name, email)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(uuidv4(), 'admin', hashedPassword, 'admin', 'System Administrator', 'admin@pos.com');
    }
    
    // Create sample categories
    const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
    if (catCount.count === 0) {
        const categories = [
            { id: uuidv4(), name: 'Groceries', description: 'Food and beverages' },
            { id: uuidv4(), name: 'Electronics', description: 'Electronic devices' },
            { id: uuidv4(), name: 'Clothing', description: 'Apparel and accessories' },
            { id: uuidv4(), name: 'Household', description: 'Home essentials' }
        ];
        categories.forEach(cat => {
            db.prepare('INSERT INTO categories (id, name, description) VALUES (?, ?, ?)').run(cat.id, cat.name, cat.description);
        });
    }
}

function logAudit(userId, action, tableName, recordId, oldValue, newValue) {
    db.prepare(`
        INSERT INTO audit_log (id, user_id, action, table_name, record_id, old_value, new_value)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), userId, action, tableName, recordId, 
           oldValue ? JSON.stringify(oldValue) : null, 
           newValue ? JSON.stringify(newValue) : null);
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1200,
        minHeight: 700,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        icon: path.join(__dirname, '../assets/icon.png'),
        title: 'POS System'
    });

    mainWindow.loadFile(path.join(__dirname, '../public/index.html'));
    
    // Open DevTools in development
    // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
    initDatabase();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        db.close();
        app.quit();
    }
});

// IPC Handlers

// Authentication
ipcMain.handle('login', async (event, username, password) => {
    const user = db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1').get(username);
    if (!user) {
        return { success: false, message: 'User not found' };
    }
    
    const valid = bcrypt.compareSync(password, user.password);
    if (!valid) {
        logAudit(user.id, 'LOGIN_FAILED', 'users', user.id, null, { username });
        return { success: false, message: 'Invalid password' };
    }
    
    logAudit(user.id, 'LOGIN_SUCCESS', 'users', user.id, null, { username });
    return { 
        success: true, 
        user: { 
            id: user.id, 
            username: user.username, 
            role: user.role, 
            full_name: user.full_name 
        } 
    };
});

ipcMain.handle('signup', async (event, username, password, fullName, email, role = 'cashier') => {
    try {
        const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (existing) {
            return { success: false, message: 'Username already exists' };
        }
        
        const hashedPassword = bcrypt.hashSync(password, 10);
        const id = uuidv4();
        
        db.prepare(`
            INSERT INTO users (id, username, password, full_name, email, role)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, username, hashedPassword, fullName, email, role);
        
        logAudit(id, 'USER_CREATED', 'users', id, null, { username, role });
        return { success: true, message: 'Account created successfully' };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

// Products
ipcMain.handle('getProducts', () => {
    return db.prepare(`
        SELECT p.*, c.name as category_name 
        FROM products p 
        LEFT JOIN categories c ON p.category_id = c.id 
        ORDER BY p.name
    `).all();
});

ipcMain.handle('searchProducts', (event, query) => {
    const searchQuery = `%${query}%`;
    return db.prepare(`
        SELECT p.*, c.name as category_name 
        FROM products p 
        LEFT JOIN categories c ON p.category_id = c.id 
        WHERE p.name LIKE ? OR p.barcode LIKE ? OR p.sku LIKE ?
        ORDER BY p.name
    `).all(searchQuery, searchQuery, searchQuery);
});

ipcMain.handle('addProduct', (event, product, userId) => {
    try {
        const id = uuidv4();
        db.prepare(`
            INSERT INTO products (id, name, description, sku, barcode, category_id, price, cost_price, stock_quantity, min_stock_level, unit, tax_rate)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id, product.name, product.description, product.sku, product.barcode,
            product.category_id, product.price, product.cost_price, product.stock_quantity,
            product.min_stock_level || 5, product.unit || 'pcs', product.tax_rate || 0
        );
        
        logAudit(userId, 'PRODUCT_CREATED', 'products', id, null, product);
        return { success: true, id };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('updateProduct', (event, id, product, userId) => {
    try {
        const oldProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        
        db.prepare(`
            UPDATE products 
            SET name = ?, description = ?, sku = ?, barcode = ?, category_id = ?, 
                price = ?, cost_price = ?, stock_quantity = ?, min_stock_level = ?, 
                unit = ?, tax_rate = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(
            product.name, product.description, product.sku, product.barcode,
            product.category_id, product.price, product.cost_price, product.stock_quantity,
            product.min_stock_level, product.unit, product.tax_rate, id
        );
        
        logAudit(userId, 'PRODUCT_UPDATED', 'products', id, oldProduct, product);
        return { success: true };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('deleteProduct', (event, id, userId) => {
    try {
        const oldProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
        db.prepare('DELETE FROM products WHERE id = ?').run(id);
        logAudit(userId, 'PRODUCT_DELETED', 'products', id, oldProduct, null);
        return { success: true };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('getLowStockProducts', () => {
    return db.prepare(`
        SELECT p.*, c.name as category_name 
        FROM products p 
        LEFT JOIN categories c ON p.category_id = c.id 
        WHERE p.stock_quantity <= p.min_stock_level
        ORDER BY p.stock_quantity ASC
    `).all();
});

// Categories
ipcMain.handle('getCategories', () => {
    return db.prepare('SELECT * FROM categories ORDER BY name').all();
});

ipcMain.handle('addCategory', (event, category, userId) => {
    try {
        const id = uuidv4();
        db.prepare('INSERT INTO categories (id, name, description) VALUES (?, ?, ?)').run(id, category.name, category.description);
        logAudit(userId, 'CATEGORY_CREATED', 'categories', id, null, category);
        return { success: true, id };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

// Customers
ipcMain.handle('getCustomers', () => {
    return db.prepare('SELECT * FROM customers ORDER BY name').all();
});

ipcMain.handle('addCustomer', (event, customer, userId) => {
    try {
        const id = uuidv4();
        db.prepare(`
            INSERT INTO customers (id, name, email, phone, address, loyalty_points)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(id, customer.name, customer.email, customer.phone, customer.address, customer.loyalty_points || 0);
        
        logAudit(userId, 'CUSTOMER_CREATED', 'customers', id, null, customer);
        return { success: true, id };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('updateCustomer', (event, id, customer, userId) => {
    try {
        const oldCustomer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
        
        db.prepare(`
            UPDATE customers 
            SET name = ?, email = ?, phone = ?, address = ?, loyalty_points = ?
            WHERE id = ?
        `).run(customer.name, customer.email, customer.phone, customer.address, customer.loyalty_points, id);
        
        logAudit(userId, 'CUSTOMER_UPDATED', 'customers', id, oldCustomer, customer);
        return { success: true };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

// Sales
ipcMain.handle('createSale', (event, saleData, userId) => {
    const transaction = db.transaction(() => {
        try {
            const saleId = uuidv4();
            const invoiceNumber = 'INV-' + Date.now();
            
            // Create sale record
            db.prepare(`
                INSERT INTO sales (id, invoice_number, customer_id, user_id, subtotal, discount, tax, total, payment_method, amount_paid, change_amount, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed')
            `).run(
                saleId, invoiceNumber, saleData.customerId, userId,
                saleData.subtotal, saleData.discount, saleData.tax, saleData.total,
                saleData.paymentMethod, saleData.amountPaid, saleData.changeAmount
            );
            
            // Create sale items and update stock
            saleData.items.forEach(item => {
                const itemId = uuidv4();
                db.prepare(`
                    INSERT INTO sale_items (id, sale_id, product_id, quantity, price, discount, tax, subtotal)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                `).run(itemId, saleId, item.product_id, item.quantity, item.price, item.discount || 0, item.tax || 0, item.subtotal);
                
                // Update product stock
                db.prepare(`
                    UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
                `).run(item.quantity, item.product_id);
            });
            
            // Update customer loyalty points if applicable
            if (saleData.customerId) {
                const pointsEarned = Math.floor(saleData.total / 10);
                db.prepare(`
                    UPDATE customers SET loyalty_points = loyalty_points + ? WHERE id = ?
                `).run(pointsEarned, saleData.customerId);
            }
            
            logAudit(userId, 'SALE_CREATED', 'sales', saleId, null, { invoiceNumber, total: saleData.total });
            
            return { success: true, saleId, invoiceNumber };
        } catch (error) {
            throw error;
        }
    });
    
    return transaction();
});

ipcMain.handle('getSales', (event, startDate, endDate) => {
    let query = `
        SELECT s.*, u.username as cashier_name, c.name as customer_name
        FROM sales s
        LEFT JOIN users u ON s.user_id = u.id
        LEFT JOIN customers c ON s.customer_id = c.id
        WHERE s.status = 'completed'
    `;
    
    const params = [];
    if (startDate && endDate) {
        query += ' AND DATE(s.created_at) BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }
    
    query += ' ORDER BY s.created_at DESC';
    
    return db.prepare(query).all(...params);
});

ipcMain.handle('getSaleDetails', (event, saleId) => {
    const sale = db.prepare(`
        SELECT s.*, u.username as cashier_name, c.name as customer_name
        FROM sales s
        LEFT JOIN users u ON s.user_id = u.id
        LEFT JOIN customers c ON s.customer_id = c.id
        WHERE s.id = ?
    `).get(saleId);
    
    const items = db.prepare(`
        SELECT si.*, p.name as product_name, p.barcode, p.sku
        FROM sale_items si
        JOIN products p ON si.product_id = p.id
        WHERE si.sale_id = ?
    `).all(saleId);
    
    return { ...sale, items };
});

// Returns
ipcMain.handle('createReturn', (event, returnData, userId) => {
    const transaction = db.transaction(() => {
        try {
            const returnId = uuidv4();
            const returnNumber = 'RET-' + Date.now();
            
            db.prepare(`
                INSERT INTO returns (id, return_number, sale_id, user_id, reason, total_refund, status)
                VALUES (?, ?, ?, ?, ?, ?, 'completed')
            `).run(returnId, returnNumber, returnData.saleId, userId, returnData.reason, returnData.totalRefund);
            
            returnData.items.forEach(item => {
                const itemId = uuidv4();
                db.prepare(`
                    INSERT INTO return_items (id, return_id, sale_item_id, product_id, quantity, refund_amount)
                    VALUES (?, ?, ?, ?, ?, ?)
                `).run(itemId, returnId, item.sale_item_id, item.product_id, item.quantity, item.refundAmount);
                
                // Restore stock
                db.prepare(`
                    UPDATE products SET stock_quantity = stock_quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
                `).run(item.quantity, item.product_id);
            });
            
            logAudit(userId, 'RETURN_CREATED', 'returns', returnId, null, { returnNumber, totalRefund: returnData.totalRefund });
            
            return { success: true, returnId, returnNumber };
        } catch (error) {
            throw error;
        }
    });
    
    return transaction();
});

// Held Sales
ipcMain.handle('holdSale', (event, cartData, customerId, notes, userId) => {
    try {
        const id = uuidv4();
        db.prepare(`
            INSERT INTO held_sales (id, user_id, cart_data, customer_id, notes)
            VALUES (?, ?, ?, ?, ?)
        `).run(id, userId, JSON.stringify(cartData), customerId, notes);
        
        logAudit(userId, 'SALE_HELD', 'held_sales', id, null, { cartData });
        return { success: true, id };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('getHeldSales', (event, userId) => {
    return db.prepare(`
        SELECT h.*, c.name as customer_name
        FROM held_sales h
        LEFT JOIN customers c ON h.customer_id = c.id
        WHERE h.user_id = ? OR 1 = 1
        ORDER BY h.created_at DESC
    `).all(userId);
});

ipcMain.handle('resumeSale', (event, id, userId) => {
    const heldSale = db.prepare('SELECT * FROM held_sales WHERE id = ?').get(id);
    if (heldSale) {
        db.prepare('DELETE FROM held_sales WHERE id = ?').run(id);
        logAudit(userId, 'SALE_RESUMED', 'held_sales', id, heldSale, null);
        return { success: true, cartData: JSON.parse(heldSale.cart_data) };
    }
    return { success: false, message: 'Held sale not found' };
});

ipcMain.handle('deleteHeldSale', (event, id, userId) => {
    const heldSale = db.prepare('SELECT * FROM held_sales WHERE id = ?').get(id);
    if (heldSale) {
        db.prepare('DELETE FROM held_sales WHERE id = ?').run(id);
        logAudit(userId, 'HELD_SALE_DELETED', 'held_sales', id, heldSale, null);
        return { success: true };
    }
    return { success: false, message: 'Held sale not found' };
});

// Reports
ipcMain.handle('getSalesReport', (event, startDate, endDate) => {
    const query = `
        SELECT 
            COUNT(*) as total_sales,
            SUM(total) as total_revenue,
            SUM(subtotal) as total_subtotal,
            SUM(discount) as total_discounts,
            SUM(tax) as total_tax
        FROM sales
        WHERE status = 'completed'
        AND DATE(created_at) BETWEEN ? AND ?
    `;
    
    return db.prepare(query).get(startDate, endDate);
});

ipcMain.handle('getTopProducts', (event, startDate, endDate, limit = 10) => {
    const query = `
        SELECT p.name, p.sku, SUM(si.quantity) as total_sold, SUM(si.subtotal) as revenue
        FROM sale_items si
        JOIN products p ON si.product_id = p.id
        JOIN sales s ON si.sale_id = s.id
        WHERE s.status = 'completed'
        AND DATE(s.created_at) BETWEEN ? AND ?
        GROUP BY p.id
        ORDER BY total_sold DESC
        LIMIT ?
    `;
    
    return db.prepare(query).all(startDate, endDate, limit);
});

// Audit Log
ipcMain.handle('getAuditLog', (event, startDate, endDate) => {
    let query = `
        SELECT a.*, u.username
        FROM audit_log a
        LEFT JOIN users u ON a.user_id = u.id
    `;
    
    const params = [];
    if (startDate && endDate) {
        query += ' WHERE DATE(a.created_at) BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }
    
    query += ' ORDER BY a.created_at DESC LIMIT 500';
    
    return db.prepare(query).all(...params);
});

// Export functions
ipcMain.handle('exportReceiptPDF', async (event, saleData) => {
    try {
        const result = await dialog.showSaveDialog(mainWindow, {
            title: 'Save Receipt',
            defaultPath: `receipt_${saleData.invoice_number}.pdf`,
            filters: [{ name: 'PDF', extensions: ['pdf'] }]
        });
        
        if (result.canceled) {
            return { success: false, message: 'Export cancelled' };
        }
        
        const doc = new PDFDocument({ size: [80, 200], margin: 5 });
        const stream = fs.createWriteStream(result.filePath);
        doc.pipe(stream);
        
        doc.fontSize(10).text('POS SYSTEM', { align: 'center' });
        doc.text('Receipt', { align: 'center' });
        doc.moveDown();
        doc.fontSize(8).text(`Invoice: ${saleData.invoice_number}`);
        doc.text(`Date: ${new Date(saleData.created_at).toLocaleString()}`);
        doc.text(`Cashier: ${saleData.cashier_name}`);
        if (saleData.customer_name) {
            doc.text(`Customer: ${saleData.customer_name}`);
        }
        doc.moveDown();
        
        doc.text('Items:', { underline: true });
        saleData.items.forEach(item => {
            doc.text(`${item.product_name} x${item.quantity}`);
            doc.text(`  $${item.price.toFixed(2)} = $${item.subtotal.toFixed(2)}`);
        });
        
        doc.moveDown();
        doc.text(`Subtotal: $${saleData.subtotal.toFixed(2)}`);
        doc.text(`Discount: $${saleData.discount.toFixed(2)}`);
        doc.text(`Tax: $${saleData.tax.toFixed(2)}`);
        doc.fontSize(10).text(`Total: $${saleData.total.toFixed(2)}`, { bold: true });
        doc.text(`Paid: $${saleData.amount_paid.toFixed(2)}`);
        doc.text(`Change: $${saleData.change_amount.toFixed(2)}`);
        
        doc.moveDown();
        doc.fontSize(8).text('Thank you for your purchase!', { align: 'center' });
        
        doc.end();
        
        return new Promise((resolve) => {
            stream.on('finish', () => {
                resolve({ success: true, filePath: result.filePath });
            });
        });
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('exportDataCSV', async (event, dataType, data) => {
    try {
        const result = await dialog.showSaveDialog(mainWindow, {
            title: `Export ${dataType}`,
            defaultPath: `${dataType}_${Date.now()}.csv`,
            filters: [{ name: 'CSV', extensions: ['csv'] }]
        });
        
        if (result.canceled) {
            return { success: false, message: 'Export cancelled' };
        }
        
        if (!data || data.length === 0) {
            return { success: false, message: 'No data to export' };
        }
        
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row => Object.values(row).map(val => 
            typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val
        ).join(','));
        
        const csv = [headers, ...rows].join('\n');
        fs.writeFileSync(result.filePath, csv);
        
        return { success: true, filePath: result.filePath };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

// Cash Sessions
ipcMain.handle('openCashSession', (event, userId, openingBalance) => {
    try {
        const id = uuidv4();
        db.prepare(`
            INSERT INTO cash_sessions (id, user_id, opening_balance, status)
            VALUES (?, ?, ?, 'open')
        `).run(id, userId, openingBalance);
        
        logAudit(userId, 'CASH_SESSION_OPENED', 'cash_sessions', id, null, { openingBalance });
        return { success: true, id };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('closeCashSession', (event, sessionId, closingBalance, userId) => {
    try {
        const session = db.prepare('SELECT * FROM cash_sessions WHERE id = ?').get(sessionId);
        
        db.prepare(`
            UPDATE cash_sessions 
            SET closing_balance = ?, expected_balance = ?, status = 'closed', closed_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(closingBalance, closingBalance, sessionId);
        
        logAudit(userId, 'CASH_SESSION_CLOSED', 'cash_sessions', sessionId, session, { closingBalance });
        return { success: true };
    } catch (error) {
        return { success: false, message: error.message };
    }
});

ipcMain.handle('getOpenCashSession', (event, userId) => {
    return db.prepare(`
        SELECT * FROM cash_sessions 
        WHERE user_id = ? AND status = 'open'
        ORDER BY opened_at DESC 
        LIMIT 1
    `).get(userId);
});

// Print receipt (trigger system print dialog)
ipcMain.handle('printReceipt', (event, saleData) => {
    mainWindow.webContents.print({
        silent: false,
        printBackground: true
    });
    return { success: true };
});
