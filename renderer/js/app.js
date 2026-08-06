// POS System Frontend Application
class POSSystem {
  constructor() {
    this.currentUser = null;
    this.cart = [];
    this.products = [];
    this.customers = [];
    this.currentPaymentMethod = 'cash';
    
    this.init();
  }

  async init() {
    this.setupEventListeners();
    this.updateDateTime();
    setInterval(() => this.updateDateTime(), 1000);
    
    // Check if user is already logged in
    const user = await window.electronAPI.getCurrentUser();
    if (user) {
      this.showApp(user);
    } else {
      this.showAuth();
    }
  }

  setupEventListeners() {
    // Auth events
    document.getElementById('showSignup').addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('loginForm').classList.add('hidden');
      document.getElementById('signupForm').classList.remove('hidden');
    });

    document.getElementById('showLogin').addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('signupForm').classList.add('hidden');
      document.getElementById('loginForm').classList.remove('hidden');
    });

    document.getElementById('loginBtn').addEventListener('click', () => this.handleLogin());
    document.getElementById('signupBtn').addEventListener('click', () => this.handleSignup());
    document.getElementById('logoutBtn').addEventListener('click', () => this.handleLogout());

    // Navigation
    document.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const view = link.dataset.view;
        this.switchView(view);
      });
    });

    // Modal
    document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modalOverlay')) {
        this.closeModal();
      }
    });

    // POS events
    document.getElementById('posSearch').addEventListener('input', (e) => this.filterProducts(e.target.value));
    document.getElementById('holdSaleBtn').addEventListener('click', () => this.holdSale());
    document.getElementById('clearCartBtn').addEventListener('click', () => this.clearCart());
    document.getElementById('checkoutBtn').addEventListener('click', () => this.checkout());

    // Payment method selection
    document.querySelectorAll('.payment-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        this.currentPaymentMethod = e.target.dataset.method;
      });
    });

    // Product management
    document.getElementById('addProductBtn').addEventListener('click', () => this.showAddProductModal());
    document.getElementById('productSearch').addEventListener('input', (e) => this.filterProductsTable(e.target.value));

    // Customer management
    document.getElementById('addCustomerBtn').addEventListener('click', () => this.showAddCustomerModal());
    document.getElementById('customerSearch').addEventListener('input', (e) => this.filterCustomersTable(e.target.value));

    // Sales filtering
    document.getElementById('filterSalesBtn').addEventListener('click', () => this.loadSalesHistory());

    // Reports
    document.getElementById('generateReportBtn').addEventListener('click', () => this.generateReport());

    // Audit export
    document.getElementById('exportAuditBtn').addEventListener('click', () => this.exportAuditLogs());
  }

  // Authentication
  async handleLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;

    if (!username || !password) {
      this.showMessage('Please enter username and password', 'error');
      return;
    }

    const result = await window.electronAPI.login({ username, password });
    
    if (result.success) {
      this.showAuthMessage('Login successful!', 'success');
      setTimeout(() => {
        this.showApp(result.data.user);
      }, 500);
    } else {
      this.showAuthMessage(result.error, 'error');
    }
  }

  async handleSignup() {
    const fullName = document.getElementById('signupFullName').value.trim();
    const username = document.getElementById('signupUsername').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const role = document.getElementById('signupRole').value;

    if (!fullName || !username || !email || !password) {
      this.showAuthMessage('All fields are required', 'error');
      return;
    }

    const result = await window.electronAPI.signup({ fullName, username, email, password, role });
    
    if (result.success) {
      this.showAuthMessage('Account created! Please login.', 'success');
      setTimeout(() => {
        document.getElementById('signupForm').classList.add('hidden');
        document.getElementById('loginForm').classList.remove('hidden');
      }, 1000);
    } else {
      this.showAuthMessage(result.error, 'error');
    }
  }

  async handleLogout() {
    await window.electronAPI.logout();
    this.currentUser = null;
    this.showAuth();
  }

  showAuth() {
    document.getElementById('authContainer').classList.remove('hidden');
    document.getElementById('appContainer').classList.add('hidden');
  }

  showApp(user) {
    this.currentUser = user;
    document.getElementById('authContainer').classList.add('hidden');
    document.getElementById('appContainer').classList.remove('hidden');
    
    // Update user display
    document.getElementById('currentUserDisplay').textContent = 
      `${user.fullName} (${user.role})`;

    // Show admin menu items if admin
    if (user.role === 'admin') {
      document.querySelectorAll('.admin-only').forEach(el => el.classList.add('visible'));
    }

    // Load initial data
    this.loadProducts();
    this.loadCustomers();
    this.checkLowStock();
    this.loadHeldSales();
    this.updateReports();
  }

  showAuthMessage(message, type) {
    const msgEl = document.getElementById('authMessage');
    msgEl.textContent = message;
    msgEl.className = `message ${type}`;
  }

  showMessage(message, type) {
    alert(`${type.toUpperCase()}: ${message}`);
  }

  // Navigation
  switchView(viewName) {
    // Update nav links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.view === viewName);
    });

    // Hide all views
    document.querySelectorAll('.view').forEach(view => view.classList.add('hidden'));

    // Show selected view
    const viewEl = document.getElementById(`${viewName}View`);
    if (viewEl) {
      viewEl.classList.remove('hidden');
    }

    // Update page title
    const titles = {
      pos: 'POS Terminal',
      products: 'Products Management',
      customers: 'Customers',
      sales: 'Sales History',
      returns: 'Returns',
      reports: 'Reports & Analytics',
      inventory: 'Inventory Management',
      audit: 'Audit Log',
      users: 'User Management'
    };
    document.getElementById('pageTitle').textContent = titles[viewName] || 'POS System';

    // Load view-specific data
    switch(viewName) {
      case 'products':
        this.renderProductsTable();
        break;
      case 'customers':
        this.renderCustomersTable();
        break;
      case 'sales':
        this.loadSalesHistory();
        break;
      case 'returns':
        this.loadReturns();
        break;
      case 'reports':
        this.updateReports();
        break;
      case 'inventory':
        this.loadInventory();
        break;
      case 'audit':
        this.loadAuditLogs();
        break;
    }
  }

  // Products
  async loadProducts() {
    const result = await window.electronAPI.getProducts();
    if (result.success) {
      this.products = result.data;
      this.renderProductGrid();
      this.populateCategoryFilter();
    }
  }

  renderProductGrid() {
    const grid = document.getElementById('productGrid');
    grid.innerHTML = '';

    this.products.forEach(product => {
      const card = document.createElement('div');
      card.className = `product-card ${product.quantity === 0 ? 'out-of-stock' : ''} ${product.quantity <= product.min_stock_level ? 'low-stock' : ''}`;
      card.innerHTML = `
        <div class="product-name">${product.name}</div>
        <div class="product-price">$${product.price.toFixed(2)}</div>
        <div class="product-stock">Stock: ${product.quantity}</div>
      `;
      
      if (product.quantity > 0) {
        card.addEventListener('click', () => this.addToCart(product));
      }
      
      grid.appendChild(card);
    });
  }

  filterProducts(query) {
    const filtered = this.products.filter(p => 
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      (p.barcode && p.barcode.includes(query)) ||
      (p.sku && p.sku.toLowerCase().includes(query.toLowerCase()))
    );
    
    // If exact barcode match, add to cart
    const exactMatch = this.products.find(p => p.barcode === query);
    if (exactMatch) {
      this.addToCart(exactMatch);
      document.getElementById('posSearch').value = '';
    }
    
    this.renderFilteredGrid(filtered);
  }

  renderFilteredGrid(products) {
    const grid = document.getElementById('productGrid');
    grid.innerHTML = '';

    products.forEach(product => {
      const card = document.createElement('div');
      card.className = `product-card ${product.quantity === 0 ? 'out-of-stock' : ''}`;
      card.innerHTML = `
        <div class="product-name">${product.name}</div>
        <div class="product-price">$${product.price.toFixed(2)}</div>
        <div class="product-stock">Stock: ${product.quantity}</div>
      `;
      
      if (product.quantity > 0) {
        card.addEventListener('click', () => this.addToCart(product));
      }
      
      grid.appendChild(card);
    });
  }

  populateCategoryFilter() {
    const categories = [...new Set(this.products.map(p => p.category).filter(Boolean))];
    const select = document.getElementById('posCategoryFilter');
    select.innerHTML = '<option value="">All Categories</option>';
    
    categories.forEach(cat => {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      select.appendChild(option);
    });
  }

  // Cart
  addToCart(product) {
    const existingItem = this.cart.find(item => item.productId === product.id);
    
    if (existingItem) {
      if (existingItem.quantity < product.quantity) {
        existingItem.quantity++;
        existingItem.totalPrice = existingItem.quantity * existingItem.unitPrice;
      } else {
        this.showMessage('Not enough stock available', 'error');
        return;
      }
    } else {
      this.cart.push({
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity: 1,
        totalPrice: product.price,
        maxStock: product.quantity
      });
    }
    
    this.updateCartDisplay();
  }

  updateCartDisplay() {
    const cartItemsEl = document.getElementById('cartItems');
    cartItemsEl.innerHTML = '';

    let subtotal = 0;

    this.cart.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      row.innerHTML = `
        <div class="cart-item-name">${item.productName}</div>
        <input type="number" value="${item.quantity}" min="1" max="${item.maxStock}" data-index="${index}">
        <div>$${item.unitPrice.toFixed(2)}</div>
        <div>$${item.totalPrice.toFixed(2)}</div>
        <button class="cart-item-remove" data-index="${index}">&times;</button>
      `;

      const qtyInput = row.querySelector('input');
      qtyInput.addEventListener('change', (e) => {
        const newQty = parseInt(e.target.value);
        if (newQty > 0 && newQty <= item.maxStock) {
          item.quantity = newQty;
          item.totalPrice = newQty * item.unitPrice;
          this.updateCartDisplay();
        }
      });

      const removeBtn = row.querySelector('.cart-item-remove');
      removeBtn.addEventListener('click', () => {
        this.cart.splice(index, 1);
        this.updateCartDisplay();
      });

      cartItemsEl.appendChild(row);
      subtotal += item.totalPrice;
    });

    const tax = subtotal * 0; // No tax by default
    const discount = 0;
    const total = subtotal - tax - discount;

    document.getElementById('cartSubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('cartTax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('cartDiscount').textContent = `$${discount.toFixed(2)}`;
    document.getElementById('cartTotal').textContent = `$${total.toFixed(2)}`;
  }

  clearCart() {
    this.cart = [];
    this.updateCartDisplay();
  }

  async holdSale() {
    if (this.cart.length === 0) {
      this.showMessage('Cart is empty', 'error');
      return;
    }

    const customerId = document.getElementById('customerSelect').value || null;
    const notes = prompt('Enter notes for this held sale (optional):');

    const result = await window.electronAPI.holdSale({
      userId: this.currentUser.id,
      cartData: this.cart,
      customerId,
      notes: notes || ''
    });

    if (result.success) {
      this.showMessage('Sale held successfully', 'success');
      this.clearCart();
      this.loadHeldSales();
    } else {
      this.showMessage(result.error, 'error');
    }
  }

  async checkout() {
    if (this.cart.length === 0) {
      this.showMessage('Cart is empty', 'error');
      return;
    }

    const total = parseFloat(document.getElementById('cartTotal').textContent.replace('$', ''));
    const amountPaid = parseFloat(document.getElementById('amountPaid').value) || total;

    if (amountPaid < total && this.currentPaymentMethod === 'cash') {
      this.showMessage('Amount paid is less than total', 'error');
      return;
    }

    const subtotal = this.cart.reduce((sum, item) => sum + item.totalPrice, 0);
    const tax = 0;
    const discount = 0;

    const saleData = {
      customerId: document.getElementById('customerSelect').value || null,
      userId: this.currentUser.id,
      items: this.cart.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice
      })),
      subtotal,
      tax,
      discount,
      total,
      paymentMethod: this.currentPaymentMethod,
      amountPaid: this.currentPaymentMethod === 'cash' ? amountPaid : total,
      notes: ''
    };

    const result = await window.electronAPI.createSale(saleData);

    if (result.success) {
      this.showMessage(`Sale completed! Invoice: ${result.data.invoiceNumber}`, 'success');
      
      // Ask to print receipt
      if (confirm('Print receipt?')) {
        await window.electronAPI.printReceipt(result.data.id);
      }
      
      this.clearCart();
      document.getElementById('amountPaid').value = '';
      this.loadProducts(); // Refresh stock
      this.updateReports();
    } else {
      this.showMessage(result.error, 'error');
    }
  }

  // Customers
  async loadCustomers() {
    const result = await window.electronAPI.getCustomers();
    if (result.success) {
      this.customers = result.data;
      this.populateCustomerSelect();
    }
  }

  populateCustomerSelect() {
    const select = document.getElementById('customerSelect');
    select.innerHTML = '<option value="">Walk-in Customer</option>';
    
    this.customers.forEach(customer => {
      const option = document.createElement('option');
      option.value = customer.id;
      option.textContent = customer.name;
      select.appendChild(option);
    });
  }

  async showAddCustomerModal() {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
      <h2>Add Customer</h2>
      <form id="addCustomerForm">
        <label>Name *</label>
        <input type="text" id="customerName" required>
        
        <label>Email</label>
        <input type="email" id="customerEmail">
        
        <label>Phone</label>
        <input type="tel" id="customerPhone">
        
        <label>Address</label>
        <textarea id="customerAddress"></textarea>
        
        <label>Notes</label>
        <textarea id="customerNotes"></textarea>
        
        <button type="submit" class="btn-primary">Save Customer</button>
      </form>
    `;

    document.getElementById('modalOverlay').classList.remove('hidden');

    document.getElementById('addCustomerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const result = await window.electronAPI.createCustomer({
        name: document.getElementById('customerName').value,
        email: document.getElementById('customerEmail').value,
        phone: document.getElementById('customerPhone').value,
        address: document.getElementById('customerAddress').value,
        notes: document.getElementById('customerNotes').value
      });

      if (result.success) {
        this.showMessage('Customer added successfully', 'success');
        this.closeModal();
        this.loadCustomers();
        this.renderCustomersTable();
      } else {
        this.showMessage(result.error, 'error');
      }
    });
  }

  renderCustomersTable() {
    const table = document.getElementById('customersTable');
    table.innerHTML = `
      <div class="table-header">
        <div>Name</div>
        <div>Email</div>
        <div>Phone</div>
        <div>Loyalty Points</div>
        <div>Total Purchases</div>
        <div>Actions</div>
      </div>
    `;

    this.customers.forEach(customer => {
      const row = document.createElement('div');
      row.className = 'table-row';
      row.innerHTML = `
        <div>${customer.name}</div>
        <div>${customer.email || '-'}</div>
        <div>${customer.phone || '-'}</div>
        <div>${customer.loyalty_points}</div>
        <div>$${customer.total_purchases.toFixed(2)}</div>
        <div class="table-actions">
          <button class="btn-secondary" onclick="app.editCustomer(${customer.id})">Edit</button>
        </div>
      `;
      table.appendChild(row);
    });
  }

  filterCustomersTable(query) {
    // Implementation for filtering customers table
  }

  // Products Table
  renderProductsTable() {
    const table = document.getElementById('productsTable');
    table.innerHTML = `
      <div class="table-header">
        <div>Name</div>
        <div>SKU</div>
        <div>Category</div>
        <div>Price</div>
        <div>Stock</div>
        <div>Actions</div>
      </div>
    `;

    this.products.forEach(product => {
      const row = document.createElement('div');
      row.className = 'table-row';
      row.innerHTML = `
        <div>${product.name}</div>
        <div>${product.sku || '-'}</div>
        <div>${product.category || '-'}</div>
        <div>$${product.price.toFixed(2)}</div>
        <div>${product.quantity}</div>
        <div class="table-actions">
          <button class="btn-secondary" onclick="app.editProduct(${product.id})">Edit</button>
          <button class="btn-danger" onclick="app.deleteProduct(${product.id})">Delete</button>
        </div>
      `;
      table.appendChild(row);
    });
  }

  async showAddProductModal() {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
      <h2>Add Product</h2>
      <form id="addProductForm">
        <label>Name *</label>
        <input type="text" id="productName" required>
        
        <label>Description</label>
        <textarea id="productDescription"></textarea>
        
        <label>SKU</label>
        <input type="text" id="productSku">
        
        <label>Barcode</label>
        <input type="text" id="productBarcode">
        
        <label>Category</label>
        <input type="text" id="productCategory">
        
        <label>Price *</label>
        <input type="number" step="0.01" id="productPrice" required>
        
        <label>Cost Price</label>
        <input type="number" step="0.01" id="productCostPrice">
        
        <label>Initial Stock</label>
        <input type="number" id="productQuantity" value="0">
        
        <label>Min Stock Level</label>
        <input type="number" id="productMinStock" value="5">
        
        <label>Unit</label>
        <input type="text" id="productUnit" value="pcs">
        
        <label>Supplier</label>
        <input type="text" id="productSupplier">
        
        <button type="submit" class="btn-primary">Save Product</button>
      </form>
    `;

    document.getElementById('modalOverlay').classList.remove('hidden');

    document.getElementById('addProductForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const result = await window.electronAPI.createProduct({
        name: document.getElementById('productName').value,
        description: document.getElementById('productDescription').value,
        sku: document.getElementById('productSku').value,
        barcode: document.getElementById('productBarcode').value,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value),
        costPrice: parseFloat(document.getElementById('productCostPrice').value) || null,
        quantity: parseInt(document.getElementById('productQuantity').value) || 0,
        minStockLevel: parseInt(document.getElementById('productMinStock').value) || 5,
        unit: document.getElementById('productUnit').value,
        supplier: document.getElementById('productSupplier').value
      });

      if (result.success) {
        this.showMessage('Product added successfully', 'success');
        this.closeModal();
        this.loadProducts();
        this.renderProductsTable();
      } else {
        this.showMessage(result.error, 'error');
      }
    });
  }

  filterProductsTable(query) {
    // Implementation for filtering products table
  }

  async editProduct(id) {
    // Implementation for editing product
    const product = this.products.find(p => p.id === id);
    if (!product) return;
    
    // Open modal with pre-filled values
    this.showMessage('Edit product functionality - implement similar to add', 'success');
  }

  async deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    
    const result = await window.electronAPI.deleteProduct(id);
    if (result.success) {
      this.showMessage('Product deleted', 'success');
      this.loadProducts();
      this.renderProductsTable();
    } else {
      this.showMessage(result.error, 'error');
    }
  }

  // Sales History
  async loadSalesHistory() {
    const dateFrom = document.getElementById('salesDateFrom').value;
    const dateTo = document.getElementById('salesDateTo').value;
    
    let result;
    if (dateFrom && dateTo) {
      result = await window.electronAPI.getSalesByDateRange(dateFrom, dateTo);
    } else {
      result = await window.electronAPI.getSales();
    }

    if (result.success) {
      this.renderSalesTable(result.data);
    }
  }

  renderSalesTable(sales) {
    const table = document.getElementById('salesTable');
    table.innerHTML = `
      <div class="table-header">
        <div>Invoice #</div>
        <div>Date</div>
        <div>Customer</div>
        <div>Cashier</div>
        <div>Total</div>
        <div>Actions</div>
      </div>
    `;

    sales.forEach(sale => {
      const row = document.createElement('div');
      row.className = 'table-row';
      row.innerHTML = `
        <div>${sale.invoice_number}</div>
        <div>${new Date(sale.created_at).toLocaleDateString()}</div>
        <div>${sale.customer_name || 'Walk-in'}</div>
        <div>${sale.cashier_name || '-'}</div>
        <div>$${sale.total.toFixed(2)}</div>
        <div class="table-actions">
          <button class="btn-secondary" onclick="app.viewSale(${sale.id})">View</button>
          <button class="btn-primary" onclick="app.reprintReceipt(${sale.id})">Reprint</button>
        </div>
      `;
      table.appendChild(row);
    });
  }

  async viewSale(id) {
    const result = await window.electronAPI.getSaleById(id);
    if (result.success) {
      const sale = result.data;
      let itemsHtml = sale.items.map(item => 
        `<tr><td>${item.product_name}</td><td>${item.quantity}</td><td>$${item.unit_price.toFixed(2)}</td><td>$${item.total_price.toFixed(2)}</td></tr>`
      ).join('');

      const modalBody = document.getElementById('modalBody');
      modalBody.innerHTML = `
        <h2>Sale Details - ${sale.invoice_number}</h2>
        <p><strong>Date:</strong> ${new Date(sale.created_at).toLocaleString()}</p>
        <p><strong>Cashier:</strong> ${sale.cashier_full_name || sale.cashier_name}</p>
        <p><strong>Customer:</strong> ${sale.customer_name || 'Walk-in'}</p>
        <table style="width:100%; margin: 1rem 0;">
          <tr style="border-bottom:1px solid #ccc;"><th>Item</th><th>Qty</th><th>Price</th><th>Total</th></tr>
          ${itemsHtml}
        </table>
        <p><strong>Subtotal:</strong> $${sale.subtotal.toFixed(2)}</p>
        <p><strong>Tax:</strong> $${sale.tax.toFixed(2)}</p>
        <p><strong>Total:</strong> $${sale.total.toFixed(2)}</p>
        <p><strong>Payment:</strong> ${sale.payment_method.toUpperCase()}</p>
        <div style="margin-top: 1rem;">
          <button class="btn-primary" onclick="app.reprintReceipt(${sale.id})">Reprint Receipt</button>
        </div>
      `;
      document.getElementById('modalOverlay').classList.remove('hidden');
    }
  }

  async reprintReceipt(id) {
    const result = await window.electronAPI.reprintReceipt(id);
    if (result.success) {
      this.showMessage('Receipt sent to printer', 'success');
    } else {
      this.showMessage(result.error, 'error');
    }
  }

  // Returns
  async loadReturns() {
    const result = await window.electronAPI.getReturns();
    if (result.success) {
      this.renderReturnsTable(result.data);
    }
  }

  renderReturnsTable(returns) {
    const table = document.getElementById('returnsTable');
    table.innerHTML = `
      <div class="table-header">
        <div>Return ID</div>
        <div>Invoice #</div>
        <div>Product</div>
        <div>Qty</div>
        <div>Refund</div>
        <div>Status</div>
      </div>
    `;

    returns.forEach(ret => {
      const row = document.createElement('div');
      row.className = 'table-row';
      row.innerHTML = `
        <div>#${ret.id}</div>
        <div>${ret.invoice_number}</div>
        <div>${ret.product_name}</div>
        <div>${ret.quantity}</div>
        <div>$${ret.refund_amount.toFixed(2)}</div>
        <div>${ret.status}</div>
      `;
      table.appendChild(row);
    });
  }

  // Reports
  async updateReports() {
    const today = new Date().toISOString().split('T')[0];
    
    // Today's sales
    const dailyResult = await window.electronAPI.getDailySales(today);
    if (dailyResult.success) {
      const data = dailyResult.data;
      document.getElementById('todaySales').textContent = `$${data.totalSales.toFixed(2)}`;
      document.getElementById('todayTransactions').textContent = data.totalTransactions;
      document.getElementById('todayAverage').textContent = `$${data.averageTransaction.toFixed(2)}`;
    }

    // Monthly sales
    const now = new Date();
    const monthlyResult = await window.electronAPI.getMonthlySales(now.getMonth() + 1, now.getFullYear());
    if (monthlyResult.success) {
      document.getElementById('monthSales').textContent = `$${monthlyResult.data.totalSales.toFixed(2)}`;
    }
  }

  async generateReport() {
    const reportType = document.getElementById('reportType').value;
    const startDate = document.getElementById('reportStartDate').value;
    const endDate = document.getElementById('reportEndDate').value;

    let result;
    switch(reportType) {
      case 'daily':
        result = await window.electronAPI.getDailySales(startDate);
        break;
      case 'monthly':
        const date = new Date(startDate);
        result = await window.electronAPI.getMonthlySales(date.getMonth() + 1, date.getFullYear());
        break;
      case 'product':
        result = await window.electronAPI.getProductPerformance(startDate, endDate);
        break;
      case 'cashier':
        result = await window.electronAPI.getCashierPerformance(startDate, endDate);
        break;
    }

    if (result && result.success) {
      console.log('Report generated:', result.data);
      this.showMessage('Report generated! Check console for data.', 'success');
      // Could display report in modal or export
    }
  }

  // Inventory
  async checkLowStock() {
    const result = await window.electronAPI.checkLowStock();
    if (result.success && result.data.length > 0) {
      document.getElementById('lowStockAlert').classList.remove('hidden');
      this.renderLowStockAlert(result.data);
    }
  }

  renderLowStockAlert(products) {
    const list = document.getElementById('lowStockList');
    list.innerHTML = '';
    
    products.forEach(product => {
      const alert = document.createElement('div');
      alert.className = 'alert-item';
      alert.innerHTML = `
        <strong>${product.name}</strong> - Only ${product.quantity} left (min: ${product.min_stock_level})
      `;
      list.appendChild(alert);
    });
  }

  async loadInventory() {
    await this.checkLowStock();
    this.renderProductsTable();
  }

  async loadHeldSales() {
    const result = await window.electronAPI.getHeldSales();
    if (result.success && result.data.length > 0) {
      document.getElementById('heldSalesCount').classList.remove('hidden');
      document.getElementById('heldSalesCount').textContent = `📝 ${result.data.length} Held`;
    }
  }

  // Audit Log
  async loadAuditLogs() {
    const result = await window.electronAPI.getAuditLogs();
    if (result.success) {
      this.renderAuditTable(result.data);
    }
  }

  renderAuditTable(logs) {
    const table = document.getElementById('auditTable');
    table.innerHTML = `
      <div class="table-header">
        <div>Timestamp</div>
        <div>User</div>
        <div>Action</div>
        <div>Table</div>
        <div>Details</div>
        <div>ID</div>
      </div>
    `;

    logs.slice(0, 100).forEach(log => {
      const row = document.createElement('div');
      row.className = 'table-row';
      row.innerHTML = `
        <div>${new Date(log.created_at).toLocaleString()}</div>
        <div>${log.username || log.full_name || '-'}</div>
        <div>${log.action}</div>
        <div>${log.table_name || '-'}</div>
        <div>${log.details || '-'}</div>
        <div>${log.record_id || '-'}</div>
      `;
      table.appendChild(row);
    });
  }

  async exportAuditLogs() {
    const result = await window.electronAPI.exportAuditLogs();
    if (result.success) {
      this.showMessage(`Audit logs exported to: ${result.data}`, 'success');
    } else {
      this.showMessage(result.error, 'error');
    }
  }

  // Utilities
  closeModal() {
    document.getElementById('modalOverlay').classList.add('hidden');
  }

  updateDateTime() {
    const now = new Date();
    document.getElementById('currentDateTime').textContent = now.toLocaleString();
  }
}

// Initialize app
const app = new POSSystem();
