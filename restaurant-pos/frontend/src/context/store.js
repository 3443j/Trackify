import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: (userData, token) => {
        set({
          user: userData,
          token,
          isAuthenticated: true
        });
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false
        });
      },

      updateUser: (userData) => {
        set({ user: userData });
      }
    }),
    {
      name: 'pos-auth-storage'
    }
  )
);

export const useCartStore = create((set, get) => ({
  cart: [],
  currentOrder: null,
  tableNumber: null,
  orderType: 'dine-in',

  addToCart: (item, quantity = 1, modifiers = [], specialInstructions = '') => {
    const { cart } = get();
    const existingItemIndex = cart.findIndex(
      (cartItem) =>
        cartItem.item._id === item._id &&
        JSON.stringify(cartItem.modifiers) === JSON.stringify(modifiers)
    );

    if (existingItemIndex > -1) {
      const newCart = [...cart];
      newCart[existingItemIndex].quantity += quantity;
      set({ cart: newCart });
    } else {
      const subtotal = item.price * quantity + modifiers.reduce((sum, mod) => {
        return sum + mod.options.reduce((modSum, opt) => modSum + opt.price, 0);
      }, 0);

      set({
        cart: [
          ...cart,
          {
            item,
            quantity,
            modifiers,
            specialInstructions,
            unitPrice: item.price,
            subtotal
          }
        ]
      });
    }
  },

  removeFromCart: (index) => {
    const { cart } = get();
    const newCart = cart.filter((_, i) => i !== index);
    set({ cart: newCart });
  },

  updateQuantity: (index, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(index);
      return;
    }

    const { cart } = get();
    const newCart = [...cart];
    newCart[index].quantity = quantity;
    
    const modifierTotal = newCart[index].modifiers.reduce((sum, mod) => {
      return sum + mod.options.reduce((modSum, opt) => modSum + opt.price, 0);
    }, 0);
    
    newCart[index].subtotal = (newCart[index].unitPrice * quantity) + modifierTotal;
    set({ cart: newCart });
  },

  clearCart: () => {
    set({ cart: [] });
  },

  setTableNumber: (number) => {
    set({ tableNumber: number });
  },

  setOrderType: (type) => {
    set({ orderType: type });
  },

  setCurrentOrder: (order) => {
    set({ currentOrder: order });
  },

  getTotals: () => {
    const { cart } = get();
    const subtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = subtotal * 0.08; // 8% tax rate
    const total = subtotal + tax;

    return { subtotal, tax, total };
  }
}));

export const useSocketStore = create((set, get) => ({
  socket: null,
  connected: false,

  connect: (socket) => {
    set({ socket, connected: true });
  },

  disconnect: () => {
    set({ socket: null, connected: false });
  },

  joinRoom: (room) => {
    const { socket } = get();
    if (socket) {
      socket.emit('joinRoom', room);
    }
  }
}));

export const useMenuStore = create((set) => ({
  categories: [],
  items: [],
  loading: false,

  setCategories: (categories) => set({ categories }),
  setItems: (items) => set({ items }),
  setLoading: (loading) => set({ loading })
}));
