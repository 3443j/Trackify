const mongoose = require('mongoose');

const tableSchema = new mongoose.Schema({
  tableNumber: { type: Number, required: true, unique: true },
  capacity: { type: Number, required: true },
  section: { 
    type: String, 
    enum: ['main', 'patio', 'bar', 'vip', 'private'], 
    default: 'main' 
  },
  status: { 
    type: String, 
    enum: ['available', 'occupied', 'reserved', 'maintenance'], 
    default: 'available' 
  },
  currentOrder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  qrCode: String,
  notes: String,
  createdAt: { type: Date, default: Date.now }
});

tableSchema.index({ section: 1, tableNumber: 1 });

module.exports = mongoose.model('Table', tableSchema);
