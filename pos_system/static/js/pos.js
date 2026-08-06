// POS System JavaScript

let cart = [];
let products = [];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadProducts();
    setupEventListeners();
});

function setupEventListeners() {
    // Product search
    const searchInput = document.getElementById('product-search');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            filterProducts(e.target.value);
        });
        
        // Handle barcode scanner input
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const barcode = e.target.value.trim();
                if (barcode) {
                    addProductByBarcode(barcode);
                    e.target.value = '';
                }
            }
        });
    }
    
    // Category filter
    const categoryFilter = document.getElementById('category-filter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', function() {
            filterProducts(document.getElementById('product-search').value, this.value);
        });
    }
    
    // Amount received calculation
    const amountReceived = document.getElementById('amount-received');
    if (amountReceived) {
        amountReceived.addEventListener('input', updateChangeDue);
    }
}

function loadProducts() {
    fetch('/api/products')
        .then(response => response.json())
        .then(data => {
            products = data;
        })
        .catch(error => console.error('Error loading products:', error));
}

function filterProducts(searchTerm, categoryId = '') {
    const grid = document.getElementById('products-grid');
    if (!grid) return;
    
    const cards = grid.querySelectorAll('.product-card');
    cards.forEach(card => {
        const name = card.querySelector('h4').textContent.toLowerCase();
        const barcode = card.querySelector('.barcode')?.textContent || '';
        const matchesSearch = name.includes(searchTerm.toLowerCase()) || 
                             barcode.includes(searchTerm);
        const matchesCategory = !categoryId || 
                               card.dataset.categoryId === categoryId;
        
        card.style.display = (matchesSearch && matchesCategory) ? 'block' : 'none';
    });
}

function addProductByBarcode(barcode) {
    const product = products.find(p => p.barcode === barcode);
    if (product) {
        addToCart(product.id);
    } else {
        // Try to search via API
        fetch(`/api/products?search=${barcode}`)
            .then(response => response.json())
            .then(data => {
                if (data.length > 0) {
                    addToCart(data[0].id);
                } else {
                    alert('Product not found!');
                }
            });
    }
}

// Product card click handler
document.addEventListener('click', function(e) {
    const productCard = e.target.closest('.product-card');
    if (productCard) {
        const productId = parseInt(productCard.dataset.productId);
        addToCart(productId);
    }
});

function addToCart(productId) {
    const existingItem = cart.find(item => item.product_id === productId);
    
    if (existingItem) {
        if (existingItem.quantity < existingItem.stock) {
            existingItem.quantity++;
            existingItem.subtotal = existingItem.quantity * existingItem.price;
        } else {
            alert('Not enough stock available!');
            return;
        }
    } else {
        const productCard = document.querySelector(`.product-card[data-product-id="${productId}"]`);
        if (!productCard) return;
        
        const price = parseFloat(productCard.dataset.price);
        const stock = parseInt(productCard.dataset.stock);
        const name = productCard.querySelector('h4').textContent;
        
        cart.push({
            product_id: productId,
            name: name,
            price: price,
            stock: stock,
            quantity: 1,
            subtotal: price
        });
    }
    
    updateCartDisplay();
}

function updateCartDisplay() {
    const cartItems = document.getElementById('cart-items');
    if (!cartItems) return;
    
    cartItems.innerHTML = '';
    
    cart.forEach((item, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.name}</td>
            <td>$${item.price.toFixed(2)}</td>
            <td>
                <button class="btn btn-sm" onclick="changeQuantity(${index}, -1)">-</button>
                ${item.quantity}
                <button class="btn btn-sm" onclick="changeQuantity(${index}, 1)">+</button>
            </td>
            <td>$${item.subtotal.toFixed(2)}</td>
            <td><button class="btn btn-sm btn-danger" onclick="removeFromCart(${index})">×</button></td>
        `;
        cartItems.appendChild(row);
    });
    
    updateTotals();
}

function changeQuantity(index, delta) {
    const item = cart[index];
    const newQuantity = item.quantity + delta;
    
    if (newQuantity <= 0) {
        removeFromCart(index);
        return;
    }
    
    if (newQuantity > item.stock) {
        alert('Not enough stock available!');
        return;
    }
    
    item.quantity = newQuantity;
    item.subtotal = item.quantity * item.price;
    updateCartDisplay();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartDisplay();
}

function updateTotals() {
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const discount = parseFloat(document.getElementById('discount')?.value) || 0;
    const taxRate = parseFloat(document.getElementById('tax-rate')?.value) || 0;
    
    const afterDiscount = subtotal - discount;
    const tax = afterDiscount * (taxRate / 100);
    const total = afterDiscount + tax;
    
    document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('total').textContent = `$${total.toFixed(2)}`;
    
    return { subtotal, discount, tax, total };
}

function clearCart() {
    if (confirm('Are you sure you want to clear the cart?')) {
        cart = [];
        updateCartDisplay();
    }
}

function holdSale() {
    if (cart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    
    const notes = prompt('Enter notes for this held sale (optional):') || '';
    const totals = updateTotals();
    const customerId = document.getElementById('customer-select')?.value;
    
    fetch('/api/hold-sale', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            items: cart,
            total_amount: totals.total,
            customer_id: customerId || null,
            notes: notes
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(`Sale held successfully! Hold Number: ${data.hold_number}`);
            clearCart();
        } else {
            alert('Error holding sale: ' + data.error);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Error holding sale');
    });
}

function showHeldSales() {
    fetch('/api/held-sales')
        .then(response => response.json())
        .then(data => {
            const tbody = document.getElementById('held-sales-body');
            tbody.innerHTML = '';
            
            data.forEach(sale => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${sale.hold_number}</td>
                    <td>${sale.user}</td>
                    <td>$${sale.total_amount.toFixed(2)}</td>
                    <td>${new Date(sale.created_at).toLocaleString()}</td>
                    <td>
                        <button class="btn btn-sm btn-success" onclick="resumeSale(${sale.id})">Resume</button>
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            openModal('held-sales-modal');
        });
}

function resumeSale(holdId) {
    fetch(`/api/resume-sale/${holdId}`, {
        method: 'POST'
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            cart = data.items;
            updateCartDisplay();
            closeModal('held-sales-modal');
        } else {
            alert('Error resuming sale: ' + data.error);
        }
    });
}

function processCheckout() {
    if (cart.length === 0) {
        alert('Cart is empty!');
        return;
    }
    
    const totals = updateTotals();
    if (totals.total <= 0) {
        alert('Invalid total amount!');
        return;
    }
    
    document.getElementById('amount-received').value = '';
    document.getElementById('change-due').textContent = '$0.00';
    openModal('checkout-modal');
}

function updateChangeDue() {
    const totals = updateTotals();
    const amountReceived = parseFloat(document.getElementById('amount-received').value) || 0;
    const change = amountReceived - totals.total;
    
    document.getElementById('change-due').textContent = `$${Math.max(0, change).toFixed(2)}`;
}

function completeSale() {
    const totals = updateTotals();
    const paymentMethod = document.getElementById('payment-method').value;
    const amountReceived = parseFloat(document.getElementById('amount-received').value) || totals.total;
    const notes = document.getElementById('sale-notes').value;
    const customerId = document.getElementById('customer-select')?.value;
    
    if (paymentMethod === 'cash' && amountReceived < totals.total) {
        alert('Amount received is less than total!');
        return;
    }
    
    fetch('/api/sale', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            items: cart,
            total_amount: totals.total,
            discount: totals.discount,
            tax: totals.tax,
            payment_method: paymentMethod,
            customer_id: customerId || null,
            notes: notes
        })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert(`Sale completed! Invoice: ${data.invoice_number}`);
            cart = [];
            updateCartDisplay();
            closeModal('checkout-modal');
            
            // Open receipt in new window
            window.open(`/receipt/${data.sale_id}`, '_blank');
            
            // Reload products to update stock
            loadProducts();
        } else {
            alert('Error completing sale: ' + data.error);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        alert('Error completing sale');
    });
}

// Customer management
function showNewCustomerModal() {
    openModal('new-customer-modal');
}

function createCustomer() {
    const name = document.getElementById('new-customer-name').value;
    const email = document.getElementById('new-customer-email').value;
    const phone = document.getElementById('new-customer-phone').value;
    const address = document.getElementById('new-customer-address').value;
    
    if (!name) {
        alert('Name is required!');
        return;
    }
    
    fetch('/api/customer', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, phone, address })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Customer created successfully!');
            closeModal('new-customer-modal');
            location.reload();
        } else {
            alert('Error creating customer: ' + data.error);
        }
    });
}

// Modal functions
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Close modal when clicking outside
window.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
        e.target.classList.remove('active');
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
    // F1 - Focus search
    if (e.key === 'F1') {
        e.preventDefault();
        document.getElementById('product-search')?.focus();
    }
    
    // F2 - Checkout
    if (e.key === 'F2') {
        e.preventDefault();
        processCheckout();
    }
    
    // Escape - Clear cart
    if (e.key === 'Escape') {
        const activeModal = document.querySelector('.modal.active');
        if (activeModal) {
            activeModal.classList.remove('active');
        }
    }
});
