const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItem: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'MenuItem', 
    required: true 
  },
  name: { type: String, required: true }, // Snapshot of item name
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  modifiers: [{
    groupName: String,
    options: [{
      name: String,
      price: { type: Number, default: 0 }
    }]
  }],
  specialInstructions: String,
  subtotal: { type: Number, required: true }
});

const paymentSchema = new mongoose.Schema({
  method: { 
    type: String, 
    enum: ['cash', 'card', 'mobile', 'split'], 
    required: true 
  },
  amount: { type: Number, required: true },
  transactionId: String,
  status: { 
    type: String, 
    enum: ['pending', 'completed', 'failed', 'refunded'], 
    default: 'pending' 
  },
  processedAt: Date
});

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true },
  tableNumber: Number,
  orderType: { 
    type: String, 
    enum: ['dine-in', 'takeout', 'delivery', 'drive-thru'], 
    required: true 
  },
  items: [orderItemSchema],
  subtotal: { type: Number, required: true },
  tax: { type: Number, required: true },
  discount: { 
    type: { type: String, enum: ['percentage', 'fixed'] },
    value: Number,
    amount: { type: Number, default: 0 },
    code: String
  },
  tip: { type: Number, default: 0 },
  total: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled'], 
    default: 'pending' 
  },
  payments: [paymentSchema],
  customer: {
    name: String,
    phone: String,
    email: String
  },
  server: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  kitchenDisplay: {
    acceptedAt: Date,
    preparingAt: Date,
    readyAt: Date
  },
  notes: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Generate order number before saving
orderSchema.pre('save', async function(next) {
  if (!this.orderNumber) {
    const date = new Date();
    const prefix = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
    
    // Get the count of orders today
    const startOfDay = new Date(date.setHours(0, 0, 0, 0));
    const endOfDay = new Date(date.setHours(23, 59, 59, 999));
    
    const count = await this.constructor.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay }
    });
    
    this.orderNumber = `${prefix}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
