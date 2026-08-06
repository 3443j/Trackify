// Global State
let currentUser = null;
let products = [];
let cart = [];
let customers = [];
let currentSaleForReturn = null;
let returnItems = [];

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    loadInitialData();
});

// Authentication Functions
function showLogin() {
    document.getElementById('login-form').classList.remove('hidden');
    document.getElementById('signup-form').classList.add('hidden');
    document.querySelector('.tab-btn:first-child').classList.add('active');
    document.querySelector('.tab-btn:last-child').classList.remove('active');
}

function showSignup() {
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('signup-form').classList.remove('hidden');
    document.querySelector('.tab-btn:first-child').classList.remove('active');
    document.querySelector('.tab-btn:last-child').classList.add('active');
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    const result = await window.electronAPI.loginUser(username, password);
    
    if (result.success) {
        currentUser = result.user;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        showApp();
    } else {
        showMessage('auth-message', result.message, 'error');
    }
});

document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('signup-username').value;
    const password = document.getElementById('signup-password').value;
    const role = document.getElementById('signup-role').value;
    
    const result = await window.electronAPI.registerUser({ username, password, role });
    
    if (result.success) {
        showMessage('auth-message', 'Account created! Please login.', 'success');
        showLogin();
    } else {
        showMessage('auth-message', result.message, 'error');
    }
});

function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showApp();
    }
}

function showApp() {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('app-section').classList.remove('hidden');
    document.getElementById('user-info').textContent = `${currentUser.username} (${currentUser.role})`;
    
    // Show/hide admin-only features
    const adminElements = document.querySelectorAll('.admin-only');
    adminElements.forEach(el => {
        el.style.display = currentUser.role === 'admin' ? 'block' : 'none';
    });
    
    loadInitialData();
    showPage('pos');
}

function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('app-section').classList.add('hidden');
    clearCart();
}

function showMessage(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.textContent = message;
    el.className = `message ${type}`;
}

// Navigation
function showPage(pageName) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(p => p.classList.add('hidden'));
    
    const navBtns = document.querySelectorAll('.nav-btn');
    navBtns.forEach(b => b.classList.remove('active'));
    
    document.getElementById(`${pageName}-page`).classList.remove('hidden');
    
    // Update active nav button
    const activeBtn = Array.from(navBtns).find(b => b.textContent.toLowerCase().includes(pageName.replace('-', ' ')));
    if (activeBtn) activeBtn.classList.add('active');
    
    // Load page-specific data
    switch(pageName) {
        case 'pos':
            renderProducts();
            break;
        case 'inventory':
            renderInventory();
            break;
        case 'sales':
            renderSales();
            break;
        case 'returns':
            renderReturns();
            break;
        case 'customers':
            renderCustomers();
            break;
        case 'reports':
            renderReports();
            break;
        case 'held-sales':
            renderHeldSales();
            break;
        case 'audit':
            renderAuditLog();
            break;
    }
}

// Data Loading
async function loadInitialData() {
    if (!currentUser) return;
    
    products = await window.electronAPI.getProducts();
    customers = await window.electronAPI.getCustomers();
    
    populateCustomerSelect();
    checkLowStock();
}

// Product Functions
function renderProducts(filter = '') {
    const grid = document.getElementById('products-grid');
    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(filter.toLowerCase()) ||
        (p.barcode && p.barcode.includes(filter)) ||
        (p.category && p.category.toLowerCase().includes(filter.toLowerCase()))
    );
    
    grid.innerHTML = filtered.map(product => `
        <div class="product-card ${product.stock <= product.minStock ? 'low-stock' : ''}" 
             onclick="addToCart('${product.id}')">
            <h3>${product.name}</h3>
            <p class="price">$${parseFloat(product.price).toFixed(2)}</p>
            <p class="stock">Stock: ${product.stock}</p>
            ${product.barcode ? `<p style="font-size:12px;color:#999;">${product.barcode}</p>` : ''}
        </div>
    `).join('');
    
    // Update quick product select dropdown
    updateQuickProductSelect();
}

function updateQuickProductSelect() {
    const select = document.getElementById('quick-product-select');
    if (select) {
        select.innerHTML = '<option value="">-- Select Product --</option>' +
            products.filter(p => p.stock > 0).map(p => 
                `<option value="${p.id}">${p.name} - $${parseFloat(p.price).toFixed(2)} (Stock: ${p.stock})</option>`
            ).join('');
    }
}

function addQuickItemToCart() {
    const productId = document.getElementById('quick-product-select').value;
    const qtyInput = document.getElementById('quick-qty');
    const quantity = parseInt(qtyInput.value) || 1;
    
    if (!productId) {
        alert('Please select a product!');
        return;
    }
    
    addToCart(productId, quantity);
    qtyInput.value = '1'; // Reset to 1
}

function searchProducts() {
    const query = document.getElementById('product-search').value;
    renderProducts(query);
}

async function openProductModal(productId = null) {
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    const title = document.getElementById('product-modal-title');
    
    form.reset();
    
    if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            title.textContent = 'Edit Product';
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-name').value = product.name;
            document.getElementById('product-barcode').value = product.barcode || '';
            document.getElementById('product-category').value = product.category || '';
            document.getElementById('product-price').value = product.price;
            document.getElementById('product-cost').value = product.cost || '';
            document.getElementById('product-stock').value = product.stock;
            document.getElementById('product-min-stock').value = product.minStock || 10;
        }
    } else {
        title.textContent = 'Add Product';
    }
    
    modal.classList.remove('hidden');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.add('hidden');
}

document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const productId = document.getElementById('product-id').value;
    const productData = {
        name: document.getElementById('product-name').value,
        barcode: document.getElementById('product-barcode').value,
        category: document.getElementById('product-category').value,
        price: parseFloat(document.getElementById('product-price').value),
        cost: parseFloat(document.getElementById('product-cost').value) || 0,
        stock: parseInt(document.getElementById('product-stock').value),
        minStock: parseInt(document.getElementById('product-min-stock').value)
    };
    
    let result;
    if (productId) {
        result = await window.electronAPI.updateProduct(productId, productData);
    } else {
        result = await window.electronAPI.addProduct(productData);
    }
    
    if (result.success) {
        closeProductModal();
        products = await window.electronAPI.getProducts();
        renderProducts();
        renderInventory();
    }
});

async function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        await window.electronAPI.deleteProduct(productId);
        products = await window.electronAPI.getProducts();
        renderProducts();
        renderInventory();
    }
}

// Cart Functions
function addToCart(productId, quantity = 1) {
    const product = products.find(p => p.id === productId);
    
    if (!product || product.stock <= 0) {
        alert('Product out of stock!');
        return;
    }
    
    const existingItem = cart.find(item => item.productId === productId);
    const currentQty = existingItem ? existingItem.quantity : 0;
    const requestedQty = currentQty + quantity;
    
    if (requestedQty > product.stock) {
        alert(`Not enough stock! Available: ${product.stock}, In cart: ${currentQty}`);
        return;
    }
    
    if (existingItem) {
        existingItem.quantity = requestedQty;
    } else {
        cart.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: quantity,
            maxStock: product.stock
        });
    }
    
    renderCart();
}

function addMultipleItemsToCart(items) {
    // Add multiple items to cart (for resuming held sales or customer orders)
    items.forEach(item => {
        addToCart(item.productId, item.quantity);
    });
}

function renderCart() {
    const cartItems = document.getElementById('cart-items');
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">Cart is empty</p>';
    } else {
        cartItems.innerHTML = cart.map((item, index) => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <strong>${item.name}</strong><br>
                    $${item.price.toFixed(2)} x ${item.quantity}
                </div>
                <div class="cart-item-controls">
                    <button class="qty-btn" onclick="updateQuantity(${index}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${index}, 1)">+</button>
                    <button class="qty-btn" style="background:var(--danger-color)" onclick="removeFromCart(${index})">×</button>
                </div>
            </div>
        `).join('');
    }
    
    updateTotals();
}

function updateQuantity(index, change) {
    const item = cart[index];
    const product = products.find(p => p.id === item.productId);
    
    const newQty = item.quantity + change;
    
    if (newQty <= 0) {
        removeFromCart(index);
        return;
    }
    
    if (newQty > product.stock) {
        alert('Not enough stock!');
        return;
    }
    
    item.quantity = newQty;
    renderCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    renderCart();
}

function updateTotals() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.1;
    const total = subtotal + tax;
    
    document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('tax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('total').textContent = `$${total.toFixed(2)}`;
}

function clearCart() {
    cart = [];
    renderCart();
}

// Checkout
async function checkout() {
    if (cart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    
    const customerId = document.getElementById('customer-select').value;
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.1;
    const total = subtotal + tax;
    
    const sale = {
        items: cart.map(item => ({
            productId: item.productId,
            name: item.name,
            price: item.price,
            quantity: item.quantity
        })),
        subtotal,
        tax,
        total,
        customerId: customerId || null,
        cashierId: currentUser.id,
        cashierName: currentUser.username
    };
    
    const result = await window.electronAPI.saveSale(sale);
    
    if (result.success) {
        showReceipt(result.sale);
        clearCart();
        products = await window.electronAPI.getProducts();
        renderProducts();
    }
}

function showReceipt(sale) {
    const modal = document.getElementById('receipt-modal');
    
    document.getElementById('receipt-id').textContent = sale.id;
    document.getElementById('receipt-date').textContent = new Date(sale.createdAt).toLocaleString();
    document.getElementById('receipt-cashier').textContent = sale.cashierName;
    
    const itemsDiv = document.getElementById('receipt-items');
    itemsDiv.innerHTML = sale.items.map(item => `
        <div class="receipt-item">
            <span>${item.name} x${item.quantity}</span>
            <span>$${(item.price * item.quantity).toFixed(2)}</span>
        </div>
    `).join('');
    
    const totalsDiv = document.getElementById('receipt-totals');
    totalsDiv.innerHTML = `
        <div class="receipt-item"><span>Subtotal:</span><span>$${sale.subtotal.toFixed(2)}</span></div>
        <div class="receipt-item"><span>Tax:</span><span>$${sale.tax.toFixed(2)}</span></div>
        <div class="receipt-item" style="font-weight:bold;font-size:16px;"><span>Total:</span><span>$${sale.total.toFixed(2)}</span></div>
    `;
    
    modal.classList.remove('hidden');
    window.currentReceipt = sale;
}

function closeReceiptModal() {
    document.getElementById('receipt-modal').classList.add('hidden');
}

function printReceiptFromModal() {
    const printArea = document.getElementById('receipt-print-area');
    const printWindow = window.open('', '', 'width=400,height=600');
    printWindow.document.write(`
        <html><head><title>Receipt</title>
        <style>body{font-family:'Courier New',monospace;padding:20px;}</style>
        </head><body>${printArea.innerHTML}</body></html>
    `);
    printWindow.document.close();
    printWindow.print();
    window.electronAPI.printReceipt(window.currentReceipt);
}

async function exportReceiptPDF() {
    const result = await window.electronAPI.exportReceiptPDF(window.currentReceipt);
    if (result.success) {
        alert('Receipt exported successfully!');
    }
}

// Hold Sale
async function holdSale() {
    if (cart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    
    const heldSale = {
        items: [...cart],
        customerId: document.getElementById('customer-select').value || null
    };
    
    await window.electronAPI.holdSale(heldSale);
    clearCart();
    alert('Sale held successfully!');
}

// Customer Functions
function populateCustomerSelect() {
    const select = document.getElementById('customer-select');
    select.innerHTML = '<option value="">Walk-in Customer</option>' +
        customers.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
}

async function openCustomerModal(customerId = null) {
    const modal = document.getElementById('customer-modal');
    const form = document.getElementById('customer-form');
    const title = document.getElementById('customer-modal-title');
    
    form.reset();
    
    if (customerId) {
        const customer = customers.find(c => c.id === customerId);
        if (customer) {
            title.textContent = 'Edit Customer';
            document.getElementById('customer-id').value = customer.id;
            document.getElementById('customer-name').value = customer.name;
            document.getElementById('customer-email').value = customer.email || '';
            document.getElementById('customer-phone').value = customer.phone || '';
            document.getElementById('customer-address').value = customer.address || '';
        }
    } else {
        title.textContent = 'Add Customer';
    }
    
    modal.classList.remove('hidden');
}

function closeCustomerModal() {
    document.getElementById('customer-modal').classList.add('hidden');
}

document.getElementById('customer-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const customerId = document.getElementById('customer-id').value;
    const customerData = {
        name: document.getElementById('customer-name').value,
        email: document.getElementById('customer-email').value,
        phone: document.getElementById('customer-phone').value,
        address: document.getElementById('customer-address').value
    };
    
    let result;
    if (customerId) {
        result = await window.electronAPI.updateCustomer(customerId, customerData);
    } else {
        result = await window.electronAPI.addCustomer(customerData);
    }
    
    if (result.success) {
        closeCustomerModal();
        customers = await window.electronAPI.getCustomers();
        populateCustomerSelect();
        renderCustomers();
    }
});

function selectCustomer() {
    // Customer selected for current sale
}

// Inventory
async function renderInventory() {
    const tbody = document.getElementById('inventory-table');
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.barcode || 'N/A'}</td>
            <td>${product.name}</td>
            <td>${product.category || 'N/A'}</td>
            <td>$${parseFloat(product.price).toFixed(2)}</td>
            <td>$${parseFloat(product.cost || 0).toFixed(2)}</td>
            <td style="color:${product.stock <= product.minStock ? 'red' : 'green'}">${product.stock}</td>
            <td>
                <button class="btn-small" onclick="openProductModal('${product.id}')">Edit</button>
                <button class="btn-small" style="background:var(--danger-color)" onclick="deleteProduct('${product.id}')">Delete</button>
            </td>
        </tr>
    `).join('');
    
    checkLowStock();
}

async function checkLowStock() {
    const lowStock = await window.electronAPI.getLowStockProducts(10);
    const alertDiv = document.getElementById('low-stock-alert');
    
    if (lowStock.length > 0) {
        alertDiv.innerHTML = `<strong>⚠️ Low Stock Alert:</strong> ${lowStock.length} product(s) need restocking: ${lowStock.map(p => p.name).join(', ')}`;
        alertDiv.classList.remove('hidden');
        document.getElementById('low-stock-count').textContent = lowStock.length;
    } else {
        alertDiv.classList.add('hidden');
        document.getElementById('low-stock-count').textContent = '0';
    }
}

// Sales
async function renderSales() {
    const sales = await window.electronAPI.getSales();
    const tbody = document.getElementById('sales-table');
    
    tbody.innerHTML = sales.map(sale => `
        <tr>
            <td>${sale.id}</td>
            <td>${new Date(sale.createdAt).toLocaleString()}</td>
            <td>${sale.customerId ? 'Registered' : 'Walk-in'}</td>
            <td>${sale.items.length}</td>
            <td>$${sale.total.toFixed(2)}</td>
            <td>${sale.cashierName}</td>
            <td>
                <button class="btn-small" onclick="reprintReceipt('${sale.id}')">Reprint</button>
            </td>
        </tr>
    `).join('');
}

function filterSales() {
    // Implement date filtering
}

async function reprintReceipt(saleId) {
    const sales = await window.electronAPI.getSales();
    const sale = sales.find(s => s.id === saleId);
    if (sale) {
        showReceipt(sale);
    }
}

async function exportSalesReport() {
    const sales = await window.electronAPI.getSales();
    const returns = await window.electronAPI.getReturns();
    
    // Combine sales and returns data for comprehensive report
    const reportData = {
        generatedAt: new Date().toISOString(),
        summary: {
            totalSales: sales.length,
            totalRevenue: sales.reduce((sum, s) => sum + s.total, 0),
            totalReturns: returns.filter(r => r.status !== 'void').length,
            totalRefunded: returns.filter(r => r.status !== 'void').reduce((sum, r) => sum + r.refundAmount, 0)
        },
        sales: sales,
        returns: returns
    };
    
    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_report_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
}

// Returns
async function renderReturns() {
    const returns = await window.electronAPI.getReturns();
    const tbody = document.getElementById('returns-table');
    
    tbody.innerHTML = returns.map(ret => {
        const itemCount = ret.items ? ret.items.reduce((sum, item) => sum + item.quantity, 0) : 0;
        return `
        <tr>
            <td>${ret.id}</td>
            <td>${new Date(ret.createdAt).toLocaleString()}</td>
            <td>${ret.saleId}</td>
            <td>${ret.returnType || 'refund'}</td>
            <td>${itemCount} items</td>
            <td>$${ret.refundAmount.toFixed(2)}</td>
            <td>${ret.reason || 'N/A'}</td>
            <td><span class="status-badge ${ret.status === 'void' ? 'status-void' : 'status-completed'}">${ret.status || 'completed'}</span></td>
        </tr>
    `}).join('');
}

function toggleCustomReason() {
    const select = document.getElementById('return-reason-select');
    const customInput = document.getElementById('return-reason-custom');
    customInput.style.display = select.value === 'other' ? 'block' : 'none';
}

async function loadSaleForReturn() {
    const saleId = document.getElementById('return-sale-id').value.trim();
    
    if (!saleId) {
        alert('Please enter a Sale ID!');
        return;
    }
    
    const sales = await window.electronAPI.getSales();
    currentSaleForReturn = sales.find(s => s.id === saleId);
    
    if (!currentSaleForReturn) {
        alert('Sale not found! Please check the Sale ID.');
        return;
    }
    
    // Check if this sale has already been fully returned
    const returns = await window.electronAPI.getReturns();
    const existingReturns = returns.filter(r => r.saleId === saleId && r.status !== 'void');
    
    // Calculate already returned quantities per product
    const returnedQty = {};
    existingReturns.forEach(ret => {
        ret.items.forEach(item => {
            returnedQty[item.productId] = (returnedQty[item.productId] || 0) + item.quantity;
        });
    });
    
    // Prepare return items with remaining quantities that can be returned
    returnItems = currentSaleForReturn.items.map(item => {
        const alreadyReturned = returnedQty[item.productId] || 0;
        const remainingQty = item.quantity - alreadyReturned;
        return { 
            ...item, 
            returnQty: 0,
            maxReturnQty: remainingQty,
            alreadyReturned: alreadyReturned
        };
    }).filter(item => item.maxReturnQty > 0);
    
    if (returnItems.length === 0) {
        alert('All items from this sale have already been returned!');
        return;
    }
    
    const div = document.getElementById('return-items');
    div.innerHTML = returnItems.map((item, index) => `
        <div class="cart-item">
            <div class="cart-item-info">
                <strong>${item.name}</strong><br>
                <span style="font-size:12px;color:#666;">Product ID: ${item.productId}</span><br>
                Purchased: ${item.quantity} | Price: $${item.price.toFixed(2)}<br>
                ${item.alreadyReturned > 0 ? `<span style="color:#f39c12;">Already returned: ${item.alreadyReturned}</span>` : ''}
            </div>
            <div class="cart-item-controls">
                <button class="qty-btn" onclick="updateReturnQty(${index}, -1)">-</button>
                <input type="number" min="0" max="${item.maxReturnQty}" value="0" 
                       id="return-qty-${index}" 
                       onchange="updateReturnQty(${index}, this.value)" 
                       style="width:60px;padding:5px;text-align:center;">
                <button class="qty-btn" onclick="updateReturnQty(${index}, 1)">+</button>
                <span style="margin-left:10px;font-size:12px;color:#999;">Max: ${item.maxReturnQty}</span>
            </div>
        </div>
    `).join('');
    
    updateRefundDisplay();
}

function updateReturnQty(index, value) {
    const inputValue = typeof value === 'object' ? value.target.value : value;
    let qty = parseInt(inputValue) || 0;
    
    const item = returnItems[index];
    if (qty < 0) qty = 0;
    if (qty > item.maxReturnQty) qty = item.maxReturnQty;
    
    returnItems[index].returnQty = qty;
    
    // Update the input field if it exists
    const inputEl = document.getElementById(`return-qty-${index}`);
    if (inputEl) {
        inputEl.value = qty;
    }
    
    updateRefundDisplay();
}

function updateRefundDisplay() {
    const refundAmount = returnItems.reduce((sum, item) => sum + (item.price * item.returnQty), 0);
    document.getElementById('refund-amount-display').textContent = `$${refundAmount.toFixed(2)}`;
}

async function processReturn(returnType = 'refund') {
    if (!currentSaleForReturn) {
        alert('Please load a sale first!');
        return;
    }
    
    const itemsToReturn = returnItems.filter(item => item.returnQty > 0);
    
    if (itemsToReturn.length === 0) {
        alert('No items selected for return! Please select at least one item.');
        return;
    }
    
    // Get return reason
    const reasonSelect = document.getElementById('return-reason-select');
    const reasonCustom = document.getElementById('return-reason-custom').value.trim();
    let reason = reasonSelect.value;
    
    if (reason === 'other' && reasonCustom) {
        reason = reasonCustom;
    } else if (!reason) {
        alert('Please select a return reason!');
        return;
    }
    
    const reasonText = reasonSelect.options[reasonSelect.selectedIndex]?.text || reason;
    
    // Get additional notes
    const notes = document.getElementById('return-notes').value.trim();
    
    // Get return type
    const finalReturnType = returnType || document.getElementById('return-type').value;
    
    const refundAmount = itemsToReturn.reduce((sum, item) => sum + (item.price * item.returnQty), 0);
    
    const returnData = {
        saleId: currentSaleForReturn.id,
        items: itemsToReturn.map(item => ({
            productId: item.productId,
            name: item.name,
            quantity: item.returnQty,
            price: item.price,
            originalSaleItemId: item.id
        })),
        refundAmount,
        returnType: finalReturnType,
        reason: reasonText,
        notes: notes,
        status: finalReturnType === 'void' ? 'void' : 'completed',
        customerId: currentSaleForReturn.customerId,
        originalTotal: currentSaleForReturn.total
    };
    
    // Confirm the return
    const confirmMsg = `Process ${finalReturnType === 'void' ? 'VOID' : 'RETURN'}?\n\n` +
        `Items: ${itemsToReturn.map(i => `${i.name} x${i.returnQty}`).join(', ')}\n` +
        `Reason: ${reasonText}\n` +
        `${finalReturnType === 'void' ? 'This will mark the entire sale as void.' : `Refund Amount: $${refundAmount.toFixed(2)}`}\n\n` +
        'Inventory will be updated automatically.';
    
    if (!confirm(confirmMsg)) {
        return;
    }
    
    const result = await window.electronAPI.processReturn(returnData);
    
    if (result.success) {
        const actionText = finalReturnType === 'void' ? 'Voided' : 'Returned';
        alert(`${actionText} processed successfully!\nRefund Amount: $${refundAmount.toFixed(2)}`);
        
        // Reset form
        renderReturns();
        currentSaleForReturn = null;
        returnItems = [];
        document.getElementById('return-items').innerHTML = '';
        document.getElementById('return-sale-id').value = '';
        document.getElementById('return-reason-select').value = '';
        document.getElementById('return-reason-custom').value = '';
        document.getElementById('return-notes').value = '';
        document.getElementById('refund-amount-display').textContent = '$0.00';
        
        // Refresh products to show updated inventory
        products = await window.electronAPI.getProducts();
        renderProducts();
    } else {
        alert('Error processing return: ' + result.message);
    }
}

// Customers
async function renderCustomers() {
    const tbody = document.getElementById('customers-table');
    
    // Calculate total purchases per customer
    const sales = await window.electronAPI.getSales();
    const customerPurchases = {};
    
    sales.forEach(sale => {
        if (sale.customerId) {
            customerPurchases[sale.customerId] = (customerPurchases[sale.customerId] || 0) + sale.total;
        }
    });
    
    tbody.innerHTML = customers.map(customer => `
        <tr>
            <td>${customer.name}</td>
            <td>${customer.email || 'N/A'}</td>
            <td>${customer.phone || 'N/A'}</td>
            <td>$${(customerPurchases[customer.id] || 0).toFixed(2)}</td>
            <td>
                <button class="btn-small" onclick="openCustomerModal('${customer.id}')">Edit</button>
            </td>
        </tr>
    `).join('');
}

// Reports
async function renderReports() {
    const sales = await window.electronAPI.getSales();
    const now = new Date();
    
    // Today's sales
    const todaySales = sales.filter(s => {
        const saleDate = new Date(s.createdAt);
        return saleDate.toDateString() === now.toDateString();
    });
    
    const todayTotal = todaySales.reduce((sum, s) => sum + s.total, 0);
    document.getElementById('today-sales').textContent = `$${todayTotal.toFixed(2)}`;
    document.getElementById('today-transactions').textContent = todaySales.length;
    
    // This week's sales
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekSales = sales.filter(s => new Date(s.createdAt) >= weekAgo);
    const weekTotal = weekSales.reduce((sum, s) => sum + s.total, 0);
    document.getElementById('week-sales').textContent = `$${weekTotal.toFixed(2)}`;
    
    // This month's sales
    const monthSales = sales.filter(s => {
        const saleDate = new Date(s.createdAt);
        return saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear();
    });
    const monthTotal = monthSales.reduce((sum, s) => sum + s.total, 0);
    document.getElementById('month-sales').textContent = `$${monthTotal.toFixed(2)}`;
    
    document.getElementById('total-products').textContent = products.length;
    
    checkLowStock();
}

// Held Sales
async function renderHeldSales() {
    const heldSales = await window.electronAPI.getHeldSales();
    const tbody = document.getElementById('held-sales-table');
    
    tbody.innerHTML = heldSales.map(hs => {
        const total = hs.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        return `
            <tr>
                <td>${hs.id}</td>
                <td>${new Date(hs.heldAt).toLocaleString()}</td>
                <td>${hs.items.length}</td>
                <td>$${total.toFixed(2)}</td>
                <td>
                    <button class="btn-small" onclick="resumeHeldSale('${hs.id}')">Resume</button>
                </td>
            </tr>
        `;
    }).join('');
}

async function resumeHeldSale(heldSaleId) {
    const result = await window.electronAPI.resumeSale(heldSaleId);
    
    if (result.success) {
        cart = result.heldSale.items;
        if (result.heldSale.customerId) {
            document.getElementById('customer-select').value = result.heldSale.customerId;
        }
        renderCart();
        showPage('pos');
        renderHeldSales();
    }
}

// Audit Log
async function renderAuditLog() {
    if (currentUser.role !== 'admin') return;
    
    const auditLog = await window.electronAPI.getAuditLog();
    const tbody = document.getElementById('audit-table');
    
    tbody.innerHTML = auditLog.reverse().map(log => `
        <tr>
            <td>${new Date(log.timestamp).toLocaleString()}</td>
            <td>${log.action}</td>
            <td>${log.userId}</td>
            <td>${JSON.stringify(log.details)}</td>
        </tr>
    `).join('');
}

async function exportAuditLog() {
    const auditLog = await window.electronAPI.getAuditLog();
    const dataStr = JSON.stringify(auditLog, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_log_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
}

// Barcode Scanner Support
document.getElementById('product-search').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const barcode = e.target.value.trim();
        const product = products.find(p => p.barcode === barcode);
        
        if (product) {
            addToCart(product.id);
            e.target.value = '';
        }
    }
});
