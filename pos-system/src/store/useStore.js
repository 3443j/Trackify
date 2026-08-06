import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

// Initial sample products
const initialProducts = [
  { id: '1', name: 'Milk', price: 2.99, category: 'Dairy', stock: 50, barcode: '1001' },
  { id: '2', name: 'Bread', price: 3.49, category: 'Bakery', stock: 30, barcode: '1002' },
  { id: '3', name: 'Eggs', price: 4.99, category: 'Dairy', stock: 100, barcode: '1003' },
  { id: '4', name: 'Apple', price: 0.99, category: 'Fruits', stock: 200, barcode: '1004' },
  { id: '5', name: 'Banana', price: 0.79, category: 'Fruits', stock: 150, barcode: '1005' },
  { id: '6', name: 'Chicken Breast', price: 8.99, category: 'Meat', stock: 40, barcode: '1006' },
  { id: '7', name: 'Rice 1kg', price: 5.49, category: 'Grains', stock: 80, barcode: '1007' },
  { id: '8', name: 'Pasta', price: 2.29, category: 'Grains', stock: 60, barcode: '1008' },
  { id: '9', name: 'Cheese', price: 6.99, category: 'Dairy', stock: 35, barcode: '1009' },
  { id: '10', name: 'Orange Juice', price: 3.99, category: 'Beverages', stock: 45, barcode: '1010' },
];

const useStore = create((set, get) => ({
  // Products state
  products: initialProducts,
  
  // Cart state
  cart: [],
  
  // Transactions history
  transactions: [],
  
  // Current view/page
  currentPage: 'pos',
  
  // Actions
  setProducts: (products) => set({ products }),
  
  addProduct: (product) => {
    const newProduct = {
      ...product,
      id: uuidv4(),
      barcode: product.barcode || uuidv4().slice(0, 8).toUpperCase()
    };
    set((state) => ({
      products: [...state.products, newProduct]
    }));
    return newProduct;
  },
  
  updateProduct: (id, updatedData) => {
    set((state) => ({
      products: state.products.map(p => 
        p.id === id ? { ...p, ...updatedData } : p
      )
    }));
  },
  
  deleteProduct: (id) => {
    set((state) => ({
      products: state.products.filter(p => p.id !== id)
    }));
  },
  
  getProductByBarcode: (barcode) => {
    return get().products.find(p => p.barcode === barcode);
  },
  
  // Cart actions
  addToCart: (product, quantity = 1) => {
    set((state) => {
      const existingItem = state.cart.find(item => item.id === product.id);
      
      if (existingItem) {
        return {
          cart: state.cart.map(item =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          )
        };
      }
      
      return {
        cart: [...state.cart, { ...product, quantity }]
      };
    });
  },
  
  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter(item => item.id !== productId)
    }));
  },
  
  updateCartItemQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }
    
    set((state) => ({
      cart: state.cart.map(item =>
        item.id === productId ? { ...item, quantity } : item
      )
    }));
  },
  
  clearCart: () => set({ cart: [] }),
  
  getCartTotal: () => {
    return get().cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  },
  
  getCartItemCount: () => {
    return get().cart.reduce((count, item) => count + item.quantity, 0);
  },
  
  // Transaction actions
  completeTransaction: (paymentMethod, customerName = '') => {
    const cart = get().cart;
    if (cart.length === 0) return null;
    
    const total = get().getCartTotal();
    const transaction = {
      id: uuidv4(),
      date: new Date().toISOString(),
      items: [...cart],
      total,
      paymentMethod,
      customerName,
      itemCount: get().getCartItemCount()
    };
    
    // Update product stock
    set((state) => ({
      products: state.products.map(product => {
        const cartItem = cart.find(item => item.id === product.id);
        if (cartItem) {
          return { ...product, stock: product.stock - cartItem.quantity };
        }
        return product;
      }),
      transactions: [transaction, ...state.transactions]
    }));
    
    get().clearCart();
    
    return transaction;
  },
  
  // Navigation
  setCurrentPage: (page) => set({ currentPage: page }),
  
  // Get statistics
  getStats: () => {
    const transactions = get().transactions;
    const today = new Date().toDateString();
    
    const todayTransactions = transactions.filter(t => 
      new Date(t.date).toDateString() === today
    );
    
    const todayRevenue = todayTransactions.reduce((sum, t) => sum + t.total, 0);
    const totalRevenue = transactions.reduce((sum, t) => sum + t.total, 0);
    
    return {
      totalProducts: get().products.length,
      totalTransactions: transactions.length,
      todayTransactions: todayTransactions.length,
      todayRevenue,
      totalRevenue,
      lowStockItems: get().products.filter(p => p.stock < 10).length
    };
  }
}));

export default useStore;
