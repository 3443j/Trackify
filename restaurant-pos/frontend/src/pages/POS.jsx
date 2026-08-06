import React, { useState, useEffect } from 'react';
import { menuAPI, ordersAPI } from '../utils/api';
import { useCartStore, useAuthStore } from '../context/store';
import toast, { Toaster } from 'react-hot-toast';

const POS = () => {
  const { user } = useAuthStore();
  const { 
    cart, addToCart, removeFromCart, updateQuantity, clearCart, getTotals,
    tableNumber, setTableNumber, orderType, setOrderType 
  } = useCartStore();
  
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModifiers, setShowModifiers] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [modifierSelections, setModifierSelections] = useState({});
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [processingOrder, setProcessingOrder] = useState(false);

  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    try {
      const [catRes, itemsRes] = await Promise.all([
        menuAPI.getCategories(),
        menuAPI.getItems({ isActive: true, isAvailable: true })
      ]);
      setCategories(catRes.data.categories);
      setItems(itemsRes.data.items);
    } catch (error) {
      toast.error('Failed to load menu');
    }
  };

  const filteredItems = items.filter(item => {
    const matchesCategory = !selectedCategory || item.category._id === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleItemClick = (item) => {
    if (item.modifierGroups && item.modifierGroups.length > 0) {
      setSelectedItem(item);
      setModifierSelections({});
      setSpecialInstructions('');
      setShowModifiers(true);
    } else {
      addToCart(item, 1);
    }
  };

  const handleAddToCartWithModifiers = () => {
    // Validate required modifiers
    for (const group of selectedItem.modifierGroups) {
      if (group.required && !modifierSelections[group.name]) {
        toast.error(`Please select ${group.name}`);
        return;
      }
    }

    const modifiers = Object.entries(modifierSelections).map(([groupName, options]) => ({
      groupName,
      options
    }));

    addToCart(selectedItem, 1, modifiers, specialInstructions);
    setShowModifiers(false);
    setSelectedItem(null);
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    setProcessingOrder(true);

    try {
      const { subtotal, tax, total } = getTotals();
      
      const orderData = {
        tableNumber,
        orderType,
        items: cart.map(item => ({
          menuItem: item.item._id,
          name: item.item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          modifiers: item.modifiers,
          specialInstructions: item.specialInstructions,
          subtotal: item.subtotal * item.quantity
        })),
        subtotal,
        tax,
        tip: 0,
        total: total,
        customer: {},
        notes: ''
      };

      const response = await ordersAPI.createOrder(orderData);
      
      toast.success(`Order ${response.data.order.orderNumber} created!`);
      clearCart();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create order');
    } finally {
      setProcessingOrder(false);
    }
  };

  const totals = getTotals();

  return (
    <div className="h-screen flex bg-slate-100">
      <Toaster position="top-center" />
      
      {/* Left Side - Menu */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white shadow-sm p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Point of Sale</h1>
              <p className="text-sm text-slate-500">Welcome, {user?.firstName}</p>
            </div>
            
            {/* Order Type & Table */}
            <div className="flex gap-3">
              <select
                value={orderType}
                onChange={(e) => setOrderType(e.target.value)}
                className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
              >
                <option value="dine-in">Dine In</option>
                <option value="takeout">Takeout</option>
                <option value="delivery">Delivery</option>
              </select>
              
              {orderType === 'dine-in' && (
                <select
                  value={tableNumber || ''}
                  onChange={(e) => setTableNumber(e.target.value ? parseInt(e.target.value) : null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                >
                  <option value="">Select Table</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                    <option key={num} value={num}>Table {num}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Search & Categories */}
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Search menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                !selectedCategory
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Items
            </button>
            {categories.map(cat => (
              <button
                key={cat._id}
                onClick={() => setSelectedCategory(cat._id)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                  selectedCategory === cat._id
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredItems.map(item => (
              <div
                key={item._id}
                onClick={() => handleItemClick(item)}
                className="bg-white rounded-xl shadow-md p-4 cursor-pointer hover:shadow-lg transition-all hover:scale-105 active:scale-95"
              >
                <div className="aspect-square bg-slate-100 rounded-lg mb-3 flex items-center justify-center text-4xl">
                  🍽️
                </div>
                <h3 className="font-semibold text-slate-800 mb-1">{item.name}</h3>
                <p className="text-sm text-slate-500 mb-2 line-clamp-2">{item.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-red-600">${item.price.toFixed(2)}</span>
                  {item.modifierGroups && item.modifierGroups.length > 0 && (
                    <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
                      Customize
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Cart */}
      <div className="w-96 bg-white shadow-lg flex flex-col">
        <div className="p-4 border-b">
          <h2 className="text-xl font-bold text-slate-800">Current Order</h2>
          {tableNumber && (
            <p className="text-sm text-slate-500">Table {tableNumber}</p>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-4">
          {cart.length === 0 ? (
            <div className="text-center text-slate-400 py-8">
              <p className="text-4xl mb-2">🛒</p>
              <p>Cart is empty</p>
              <p className="text-sm">Click items to add them</p>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((item, index) => (
                <div key={index} className="bg-slate-50 rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h4 className="font-medium text-slate-800">{item.item.name}</h4>
                      {item.modifiers.length > 0 && (
                        <p className="text-xs text-slate-500">
                          {item.modifiers.map(m => m.options.map(o => o.name).join(', ')).join('; ')}
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-slate-800">
                      ${(item.subtotal * item.quantity).toFixed(2)}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(index, item.quantity - 1)}
                        className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(index, item.quantity + 1)}
                        className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300 flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(index)}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totals & Checkout */}
        <div className="border-t p-4 space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>${totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Tax (8%)</span>
              <span>${totals.tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xl font-bold text-slate-800 pt-2 border-t">
              <span>Total</span>
              <span>${totals.total.toFixed(2)}</span>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || processingOrder}
            className="w-full bg-red-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {processingOrder ? 'Processing...' : 'Place Order'}
          </button>

          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="w-full bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-300 transition-colors"
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>

      {/* Modals */}
      {showModifiers && selectedItem && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-4">{selectedItem.name}</h2>
              <p className="text-slate-600 mb-6">{selectedItem.description}</p>

              {selectedItem.modifierGroups.map((group, groupIndex) => (
                <div key={groupIndex} className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-slate-800">{group.name}</h3>
                    {group.required && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full">Required</span>
                    )}
                  </div>
                  <div className="space-y-2">
                    {group.options.map((option, optIndex) => (
                      <label
                        key={optIndex}
                        className={`flex items-center justify-between p-3 rounded-lg border-2 cursor-pointer transition-all ${
                          modifierSelections[group.name]?.some(o => o.name === option.name)
                            ? 'border-red-500 bg-red-50'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type={group.type === 'multiple' ? 'checkbox' : 'radio'}
                            name={group.name}
                            onChange={(e) => {
                              if (e.target.checked) {
                                const newSelection = group.type === 'multiple'
                                  ? [...(modifierSelections[group.name] || []), option]
                                  : [option];
                                setModifierSelections({
                                  ...modifierSelections,
                                  [group.name]: newSelection
                                });
                              } else {
                                setModifierSelections({
                                  ...modifierSelections,
                                  [group.name]: modifierSelections[group.name]?.filter(
                                    o => o.name !== option.name
                                  )
                                });
                              }
                            }}
                            className="w-4 h-4 text-red-600"
                          />
                          <span className="text-slate-800">{option.name}</span>
                        </div>
                        {option.price > 0 && (
                          <span className="text-slate-600">+${option.price.toFixed(2)}</span>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <div className="mb-6">
                <h3 className="font-semibold text-slate-800 mb-3">Special Instructions</h3>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Any allergies or special requests?"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none resize-none"
                  rows="3"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowModifiers(false)}
                  className="flex-1 bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold hover:bg-slate-300"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddToCartWithModifiers}
                  className="flex-1 bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700"
                >
                  Add to Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default POS;
