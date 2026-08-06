import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Search, Plus, Minus, Trash2 } from 'lucide-react';

const POS = () => {
  const { products, cart, addToCart, removeFromCart, updateCartItemQuantity, getCartTotal, completeTransaction, clearCart } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [showCheckout, setShowCheckout] = useState(false);
  const [transactionComplete, setTransactionComplete] = useState(null);

  const categories = ['All', ...new Set(products.map(p => p.category))];
  
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.barcode.includes(searchTerm);
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCheckout = () => {
    if (cart.length === 0) return;
    
    const transaction = completeTransaction(paymentMethod);
    setTransactionComplete(transaction);
    setShowCheckout(false);
    
    setTimeout(() => {
      setTransactionComplete(null);
    }, 5000);
  };

  const formatCurrency = (amount) => {
    return '$' + amount.toFixed(2);
  };

  return (
    <div style={styles.container}>
      {/* Left Side - Products */}
      <div style={styles.productsSection}>
        <div style={styles.header}>
          <h1 style={styles.title}>Point of Sale</h1>
          <div style={styles.searchBar}>
            <Search size={20} color="#666" />
            <input
              type="text"
              placeholder="Search by name or barcode..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={styles.searchInput}
            />
          </div>
        </div>

        {/* Categories */}
        <div style={styles.categories}>
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              style={{
                ...styles.categoryBtn,
                backgroundColor: selectedCategory === category ? '#4a90d9' : '#f0f0f0',
                color: selectedCategory === category ? 'white' : '#333'
              }}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div style={styles.productsGrid}>
          {filteredProducts.map(product => (
            <div 
              key={product.id} 
              style={{
                ...styles.productCard,
                opacity: product.stock === 0 ? 0.5 : 1
              }}
              onClick={() => product.stock > 0 && addToCart(product)}
            >
              <h3 style={styles.productName}>{product.name}</h3>
              <p style={styles.productPrice}>{formatCurrency(product.price)}</p>
              <p style={{
                ...styles.productStock,
                color: product.stock < 10 ? '#dc3545' : '#28a745'
              }}>
                Stock: {product.stock}
              </p>
              <p style={styles.productBarcode}>Barcode: {product.barcode}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right Side - Cart */}
      <div style={styles.cartSection}>
        <div style={styles.cartHeader}>
          <h2 style={styles.cartTitle}>Current Order</h2>
          <button 
            onClick={clearCart}
            style={styles.clearCartBtn}
            disabled={cart.length === 0}
          >
            Clear All
          </button>
        </div>

        <div style={styles.cartItems}>
          {cart.length === 0 ? (
            <p style={styles.emptyCart}>No items in cart</p>
          ) : (
            cart.map(item => (
              <div key={item.id} style={styles.cartItem}>
                <div style={styles.cartItemInfo}>
                  <h4 style={styles.cartItemName}>{item.name}</h4>
                  <p style={styles.cartItemPrice}>{formatCurrency(item.price)}</p>
                </div>
                <div style={styles.quantityControls}>
                  <button
                    onClick={() => updateCartItemQuantity(item.id, item.quantity - 1)}
                    style={styles.qtyBtn}
                  >
                    <Minus size={16} />
                  </button>
                  <span style={styles.quantity}>{item.quantity}</span>
                  <button
                    onClick={() => updateCartItemQuantity(item.id, item.quantity + 1)}
                    style={styles.qtyBtn}
                    disabled={item.quantity >= item.stock}
                  >
                    <Plus size={16} />
                  </button>
                  <button
                    onClick={() => removeFromCart(item.id)}
                    style={styles.removeBtn}
                  >
                    <Trash2 size={16} color="#dc3545" />
                  </button>
                </div>
                <div style={styles.itemTotal}>
                  {formatCurrency(item.price * item.quantity)}
                </div>
              </div>
            ))
          )}
        </div>

        <div style={styles.cartFooter}>
          <div style={styles.summaryRow}>
            <span>Subtotal:</span>
            <span>{formatCurrency(getCartTotal())}</span>
          </div>
          <div style={styles.summaryRow}>
            <span>Tax (0%):</span>
            <span>$0.00</span>
          </div>
          <div style={{...styles.summaryRow, ...styles.totalRow}}>
            <span>Total:</span>
            <span>{formatCurrency(getCartTotal())}</span>
          </div>
          
          <button
            onClick={() => setShowCheckout(true)}
            style={{
              ...styles.checkoutBtn,
              opacity: cart.length === 0 ? 0.5 : 1
            }}
            disabled={cart.length === 0}
          >
            Proceed to Checkout
          </button>
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckout && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h2 style={styles.modalTitle}>Checkout</h2>
            
            <div style={styles.orderSummary}>
              <h3>Order Summary</h3>
              {cart.map(item => (
                <div key={item.id} style={styles.summaryItem}>
                  <span>{item.name} x{item.quantity}</span>
                  <span>{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <div style={{...styles.summaryItem, ...styles.summaryTotal}}>
                <strong>Total</strong>
                <strong>{formatCurrency(getCartTotal())}</strong>
              </div>
            </div>

            <div style={styles.paymentSection}>
              <label style={styles.label}>Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                style={styles.select}
              >
                <option value="cash">Cash</option>
                <option value="card">Credit/Debit Card</option>
                <option value="mobile">Mobile Payment</option>
              </select>
            </div>

            <div style={styles.modalActions}>
              <button
                onClick={() => setShowCheckout(false)}
                style={styles.cancelBtn}
              >
                Cancel
              </button>
              <button
                onClick={handleCheckout}
                style={styles.confirmBtn}
              >
                Complete Sale
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Complete Notification */}
      {transactionComplete && (
        <div style={styles.notification}>
          <h3>✓ Transaction Complete!</h3>
          <p>Transaction ID: {transactionComplete.id.slice(0, 8)}</p>
          <p>Total: {formatCurrency(transactionComplete.total)}</p>
          <p>Payment: {transactionComplete.paymentMethod.toUpperCase()}</p>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    height: 'calc(100vh - 60px)',
    gap: '20px',
    padding: '20px',
  },
  productsSection: {
    flex: '1',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  header: {
    marginBottom: '20px',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    marginBottom: '15px',
    color: '#333',
  },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '10px 15px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  },
  searchInput: {
    border: 'none',
    marginLeft: '10px',
    flex: '1',
    fontSize: '14px',
  },
  categories: {
    display: 'flex',
    gap: '10px',
    marginBottom: '20px',
    overflowX: 'auto',
    paddingBottom: '10px',
  },
  categoryBtn: {
    padding: '8px 16px',
    borderRadius: '20px',
    border: 'none',
    cursor: 'pointer',
    fontWeight: '500',
    fontSize: '14px',
    whiteSpace: 'nowrap',
  },
  productsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '15px',
    overflowY: 'auto',
    padding: '5px',
  },
  productCard: {
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '15px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.2s',
  },
  productName: {
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '8px',
    color: '#333',
  },
  productPrice: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#4a90d9',
    marginBottom: '5px',
  },
  productStock: {
    fontSize: '12px',
    marginBottom: '5px',
  },
  productBarcode: {
    fontSize: '11px',
    color: '#666',
  },
  cartSection: {
    width: '400px',
    backgroundColor: 'white',
    borderRadius: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
    display: 'flex',
    flexDirection: 'column',
  },
  cartHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px',
    borderBottom: '1px solid #eee',
  },
  cartTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333',
  },
  clearCartBtn: {
    padding: '8px 16px',
    backgroundColor: '#f0f0f0',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
  },
  cartItems: {
    flex: '1',
    overflowY: 'auto',
    padding: '15px',
  },
  emptyCart: {
    textAlign: 'center',
    color: '#999',
    marginTop: '50px',
  },
  cartItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 0',
    borderBottom: '1px solid #f0f0f0',
    gap: '10px',
  },
  cartItemInfo: {
    flex: '1',
  },
  cartItemName: {
    fontSize: '14px',
    fontWeight: '500',
    marginBottom: '4px',
  },
  cartItemPrice: {
    fontSize: '13px',
    color: '#666',
  },
  quantityControls: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  qtyBtn: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    border: '1px solid #ddd',
    backgroundColor: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  quantity: {
    fontSize: '14px',
    fontWeight: '600',
    minWidth: '20px',
    textAlign: 'center',
  },
  removeBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
  },
  itemTotal: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    minWidth: '60px',
    textAlign: 'right',
  },
  cartFooter: {
    padding: '20px',
    borderTop: '1px solid #eee',
    backgroundColor: '#f8f9fa',
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '10px',
    fontSize: '14px',
  },
  totalRow: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginTop: '15px',
    paddingTop: '15px',
    borderTop: '2px solid #ddd',
  },
  checkoutBtn: {
    width: '100%',
    padding: '15px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    marginTop: '15px',
    cursor: 'pointer',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '30px',
    width: '500px',
    maxWidth: '90%',
    maxHeight: '80vh',
    overflowY: 'auto',
  },
  modalTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    marginBottom: '20px',
    textAlign: 'center',
  },
  orderSummary: {
    backgroundColor: '#f8f9fa',
    padding: '20px',
    borderRadius: '8px',
    marginBottom: '20px',
  },
  summaryItem: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    fontSize: '14px',
  },
  summaryTotal: {
    borderTop: '2px solid #ddd',
    marginTop: '10px',
    paddingTop: '10px',
    fontSize: '16px',
  },
  paymentSection: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    marginBottom: '8px',
    fontWeight: '500',
    fontSize: '14px',
  },
  select: {
    width: '100%',
    padding: '12px',
    borderRadius: '6px',
    border: '1px solid #ddd',
    fontSize: '14px',
  },
  modalActions: {
    display: 'flex',
    gap: '15px',
  },
  cancelBtn: {
    flex: '1',
    padding: '12px',
    backgroundColor: '#6c757d',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  confirmBtn: {
    flex: '1',
    padding: '12px',
    backgroundColor: '#28a745',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
  },
  notification: {
    position: 'fixed',
    top: '20px',
    right: '20px',
    backgroundColor: '#28a745',
    color: 'white',
    padding: '20px 30px',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
    zIndex: 1001,
    animation: 'slideIn 0.3s ease-out',
  },
};

export default POS;
