// Global state
let products = [];
let cart = [];
let allProducts = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  updateDateTime();
  setInterval(updateDateTime, 1000);
  loadProducts();
  loadTransactions();
  loadDailySales();
});

function updateDateTime() {
  const now = new Date();
  document.getElementById('datetime').textContent = now.toLocaleString();
}

function showSection(section) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  
  document.getElementById(`${section}-section`).classList.add('active');
  event.target.classList.add('active');
  
  if (section === 'products') loadProductsTable();
  if (section === 'transactions') loadTransactions();
  if (section === 'reports') loadDailySales();
}

// Product functions
async function loadProducts() {
  try {
    products = await window.electronAPI.getProducts();
    allProducts = [...products];
    renderProductGrid(products);
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

function renderProductGrid(productList) {
  const grid = document.getElementById('product-grid');
  grid.innerHTML = productList.map(p => `
    <div class="product-card" onclick="addToCart(${p.id})">
      <h3>${p.name}</h3>
      <div class="price">$${p.price.toFixed(2)}</div>
      <div class="stock">Stock: ${p.stock}</div>
    </div>
  `).join('');
}

function filterProducts(query) {
  const filtered = allProducts.filter(p => 
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    (p.barcode && p.barcode.includes(query))
  );
  renderProductGrid(filtered);
}

function addToCart(productId) {
  const product = products.find(p => p.id === productId);
  if (!product || product.stock <= 0) return;
  
  const existingItem = cart.find(item => item.productId === productId);
  if (existingItem) {
    if (existingItem.quantity < product.stock) {
      existingItem.quantity++;
      existingItem.subtotal = existingItem.quantity * existingItem.unitPrice;
    }
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      unitPrice: product.price,
      quantity: 1,
      subtotal: product.price
    });
  }
  
  renderCart();
}

function renderCart() {
  const cartItems = document.getElementById('cart-items');
  const cartTotal = document.getElementById('cart-total');
  
  cartItems.innerHTML = cart.map((item, index) => `
    <div class="cart-item">
      <div class="cart-item-info">
        <strong>${item.name}</strong><br>
        $${item.unitPrice.toFixed(2)} x ${item.quantity}
      </div>
      <div class="cart-item-controls">
        <button class="btn btn-warning" onclick="updateCartQuantity(${index}, -1)">-</button>
        <span>${item.quantity}</span>
        <button class="btn btn-primary" onclick="updateCartQuantity(${index}, 1)">+</button>
        <button class="btn btn-danger" onclick="removeFromCart(${index})">×</button>
      </div>
    </div>
  `).join('');
  
  const total = cart.reduce((sum, item) => sum + item.subtotal, 0);
  cartTotal.textContent = `$${total.toFixed(2)}`;
}

function updateCartQuantity(index, change) {
  const item = cart[index];
  const product = products.find(p => p.id === item.productId);
  
  if (change < 0 && item.quantity === 1) {
    removeFromCart(index);
    return;
  }
  
  if (change > 0 && item.quantity >= product.stock) {
    alert('Not enough stock available');
    return;
  }
  
  item.quantity += change;
  item.subtotal = item.quantity * item.unitPrice;
  renderCart();
}

function removeFromCart(index) {
  cart.splice(index, 1);
  renderCart();
}

function checkout() {
  if (cart.length === 0) {
    alert('Cart is empty');
    return;
  }
  
  const total = cart.reduce((sum, item) => sum + item.subtotal, 0);
  document.getElementById('checkout-total').textContent = `$${total.toFixed(2)}`;
  document.getElementById('checkout-modal').classList.add('active');
}

function closeCheckoutModal() {
  document.getElementById('checkout-modal').classList.remove('active');
}

async function completeCheckout(event) {
  event.preventDefault();
  
  const customerName = document.getElementById('customer-name').value;
  const paymentMethod = document.getElementById('payment-method').value;
  const totalAmount = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const transactionNumber = 'TXN-' + Date.now();
  
  const transaction = {
    transactionNumber,
    totalAmount,
    paymentMethod,
    customerName: customerName || 'Walk-in Customer',
    items: cart.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal
    }))
  };
  
  try {
    await window.electronAPI.saveTransaction(transaction);
    
    // Update stock
    for (const item of cart) {
      const product = products.find(p => p.id === item.productId);
      if (product) {
        await window.electronAPI.updateProduct(item.productId, {
          ...product,
          stock: product.stock - item.quantity
        });
      }
    }
    
    alert(`Sale completed! Transaction #${transactionNumber}`);
    cart = [];
    renderCart();
    closeCheckoutModal();
    loadProducts();
    loadTransactions();
    loadDailySales();
  } catch (error) {
    console.error('Error completing checkout:', error);
    alert('Error completing transaction');
  }
}

// Product management
function openProductModal(productId = null) {
  const modal = document.getElementById('product-modal');
  const title = document.getElementById('modal-title');
  
  if (productId) {
    const product = products.find(p => p.id === productId);
    document.getElementById('product-id').value = product.id;
    document.getElementById('product-name').value = product.name;
    document.getElementById('product-barcode').value = product.barcode || '';
    document.getElementById('product-price').value = product.price;
    document.getElementById('product-cost').value = product.cost || 0;
    document.getElementById('product-stock').value = product.stock;
    document.getElementById('product-category').value = product.category || '';
    title.textContent = 'Edit Product';
  } else {
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';
    title.textContent = 'Add Product';
  }
  
  modal.classList.add('active');
}

function closeProductModal() {
  document.getElementById('product-modal').classList.remove('active');
}

async function saveProduct(event) {
  event.preventDefault();
  
  const id = document.getElementById('product-id').value;
  const product = {
    name: document.getElementById('product-name').value,
    barcode: document.getElementById('product-barcode').value,
    price: parseFloat(document.getElementById('product-price').value),
    cost: parseFloat(document.getElementById('product-cost').value) || 0,
    stock: parseInt(document.getElementById('product-stock').value),
    category: document.getElementById('product-category').value
  };
  
  try {
    if (id) {
      await window.electronAPI.updateProduct(parseInt(id), product);
    } else {
      await window.electronAPI.addProduct(product);
    }
    
    closeProductModal();
    loadProducts();
    loadProductsTable();
  } catch (error) {
    console.error('Error saving product:', error);
    alert('Error saving product. Barcode might already exist.');
  }
}

async function deleteProduct(id) {
  if (!confirm('Are you sure you want to delete this product?')) return;
  
  try {
    await window.electronAPI.deleteProduct(id);
    loadProducts();
    loadProductsTable();
  } catch (error) {
    console.error('Error deleting product:', error);
  }
}

function loadProductsTable() {
  const tbody = document.getElementById('products-table');
  tbody.innerHTML = products.map(p => `
    <tr>
      <td>${p.id}</td>
      <td>${p.name}</td>
      <td>${p.barcode || '-'}</td>
      <td>$${p.price.toFixed(2)}</td>
      <td>${p.stock}</td>
      <td>${p.category || '-'}</td>
      <td>
        <button class="btn btn-primary" onclick="openProductModal(${p.id})">Edit</button>
        <button class="btn btn-danger" onclick="deleteProduct(${p.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

// Transactions
async function loadTransactions() {
  try {
    const transactions = await window.electronAPI.getTransactions();
    const tbody = document.getElementById('transactions-table');
    tbody.innerHTML = transactions.map(t => `
      <tr>
        <td>${t.transaction_number}</td>
        <td>${new Date(t.created_at).toLocaleString()}</td>
        <td>${t.customer_name}</td>
        <td>${t.payment_method}</td>
        <td>$${t.total_amount.toFixed(2)}</td>
        <td><button class="btn btn-primary" onclick="viewTransaction(${t.id})">View</button></td>
      </tr>
    `).join('');
  } catch (error) {
    console.error('Error loading transactions:', error);
  }
}

async function viewTransaction(id) {
  try {
    const details = await window.electronAPI.getTransactionDetails(id);
    let message = 'Transaction Details:\n\n';
    details.forEach(item => {
      message += `${item.product_name} x ${item.quantity} = $${item.subtotal.toFixed(2)}\n`;
    });
    alert(message);
  } catch (error) {
    console.error('Error viewing transaction:', error);
  }
}

// Reports
async function loadDailySales() {
  try {
    const today = new Date().toISOString().split('T')[0];
    const sales = await window.electronAPI.getDailySales(today);
    
    document.getElementById('today-sales').textContent = `$${sales.total ? sales.total.toFixed(2) : '0.00'}`;
    document.getElementById('today-count').textContent = sales.count || 0;
  } catch (error) {
    console.error('Error loading daily sales:', error);
  }
}
