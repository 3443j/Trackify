const mongoose = require('mongoose');

const inventoryItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  sku: { type: String, unique: true, sparse: true },
  category: { type: String, enum: ['produce', 'meat', 'dairy', 'dry-goods', 'beverages', 'supplies'] },
  unit: { 
    type: String, 
    enum: ['kg', 'g', 'lb', 'oz', 'l', 'ml', 'gal', 'qt', 'pt', 'cup', 'piece', 'case'],
    required: true 
  },
  currentStock: { type: Number, required: true, default: 0 },
  minStock: { type: Number, required: true }, // Reorder point
  maxStock: { type: Number }, // Maximum storage capacity
  costPerUnit: { type: Number, required: true },
  supplier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier'
  },
  lastRestocked: Date,
  expiryDate: Date,
  location: String, // Storage location
  isActive: { type: Boolean, default: true }
});

inventoryItemSchema.index({ category: 1, name: 1 });

module.exports = mongoose.model('InventoryItem', inventoryItemSchema);
