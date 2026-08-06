const mongoose = require('mongoose');

const menuCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: String,
  displayOrder: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  image: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('MenuCategory', menuCategorySchema);
