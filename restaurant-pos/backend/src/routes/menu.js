const express = require('express');
const router = express.Router();
const MenuItem = require('../models/MenuItem');
const MenuCategory = require('../models/MenuCategory');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// @route   GET /api/menu/categories
// @desc    Get all menu categories
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const categories = await MenuCategory.find({ isActive: true })
      .sort({ displayOrder: 1, name: 1 });
    
    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/menu/categories
// @desc    Create a new category
// @access  Private (Manager/Admin)
router.post('/categories', authMiddleware, roleMiddleware('admin', 'manager'), async (req, res) => {
  try {
    const { name, description, displayOrder, image } = req.body;
    
    const category = new MenuCategory({
      name,
      description,
      displayOrder,
      image
    });
    
    await category.save();
    res.status(201).json({ message: 'Category created', category });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/menu/categories/:id
// @desc    Update a category
// @access  Private (Manager/Admin)
router.put('/categories/:id', authMiddleware, roleMiddleware('admin', 'manager'), async (req, res) => {
  try {
    const { name, description, displayOrder, image, isActive } = req.body;
    
    const category = await MenuCategory.findByIdAndUpdate(
      req.params.id,
      { name, description, displayOrder, image, isActive, updatedAt: Date.now() },
      { new: true }
    );
    
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }
    
    res.json({ message: 'Category updated', category });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/menu/items
// @desc    Get all menu items (with optional filters)
// @access  Public
router.get('/items', async (req, res) => {
  try {
    const { category, isActive, isAvailable, search } = req.query;
    
    let query = {};
    
    if (category) query.category = category;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (isAvailable !== undefined) query.isAvailable = isAvailable === 'true';
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }
    
    const items = await MenuItem.find(query)
      .populate('category', 'name')
      .sort({ name: 1 });
    
    res.json({ items });
  } catch (error) {
    console.error('Get menu items error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/menu/items/:id
// @desc    Get a single menu item with details
// @access  Public
router.get('/items/:id', async (req, res) => {
  try {
    const item = await MenuItem.findById(req.params.id)
      .populate('category', 'name');
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    res.json({ item });
  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/menu/items
// @desc    Create a new menu item
// @access  Private (Manager/Admin)
router.post('/items', authMiddleware, roleMiddleware('admin', 'manager'), async (req, res) => {
  try {
    const {
      name, description, price, cost, category, image,
      preparationTime, calories, allergens, tags, modifierGroups
    } = req.body;
    
    const item = new MenuItem({
      name,
      description,
      price,
      cost,
      category,
      image,
      preparationTime,
      calories,
      allergens,
      tags,
      modifierGroups
    });
    
    await item.save();
    res.status(201).json({ message: 'Item created', item });
  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/menu/items/:id
// @desc    Update a menu item
// @access  Private (Manager/Admin)
router.put('/items/:id', authMiddleware, roleMiddleware('admin', 'manager'), async (req, res) => {
  try {
    const updateData = { ...req.body, updatedAt: Date.now() };
    
    const item = await MenuItem.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('category', 'name');
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    res.json({ message: 'Item updated', item });
  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/menu/items/:id
// @desc    Delete a menu item (soft delete by setting isActive to false)
// @access  Private (Admin)
router.delete('/items/:id', authMiddleware, roleMiddleware('admin'), async (req, res) => {
  try {
    const item = await MenuItem.findByIdAndUpdate(
      req.params.id,
      { isActive: false, updatedAt: Date.now() },
      { new: true }
    );
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    res.json({ message: 'Item deleted' });
  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PATCH /api/menu/items/:id/availability
// @desc    Toggle item availability
// @access  Private (Manager/Admin/Kitchen)
router.patch('/items/:id/availability', authMiddleware, async (req, res) => {
  try {
    const { isAvailable } = req.body;
    
    const item = await MenuItem.findByIdAndUpdate(
      req.params.id,
      { isAvailable, updatedAt: Date.now() },
      { new: true }
    );
    
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }
    
    res.json({ message: 'Availability updated', item });
  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
