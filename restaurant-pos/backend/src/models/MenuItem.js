const mongoose = require('mongoose');

const modifierOptionSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, default: 0 },
  isDefault: { type: Boolean, default: false }
});

const modifierGroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['single', 'multiple'], 
    default: 'single' 
  },
  required: { type: Boolean, default: false },
  minSelections: { type: Number, default: 1 },
  maxSelections: { type: Number, default: 1 },
  options: [modifierOptionSchema]
});

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: String,
  price: { type: Number, required: true },
  cost: { type: Number }, // For profit tracking
  category: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'MenuCategory', 
    required: true 
  },
  image: String,
  isActive: { type: Boolean, default: true },
  isAvailable: { type: Boolean, default: true },
  preparationTime: { type: Number, default: 0 }, // in minutes
  calories: Number,
  allergens: [String],
  tags: [String],
  modifierGroups: [modifierGroupSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

menuItemSchema.index({ category: 1, displayOrder: 1 });

module.exports = mongoose.model('MenuItem', menuItemSchema);
