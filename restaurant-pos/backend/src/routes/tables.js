const express = require('express');
const router = express.Router();
const Table = require('../models/Table');
const { authMiddleware } = require('../middleware/auth');

// @route   GET /api/tables
// @desc    Get all tables with optional filters
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { section, status } = req.query;
    
    let query = {};
    if (section) query.section = section;
    if (status) query.status = status;

    const tables = await Table.find(query)
      .populate('currentOrder', 'orderNumber total status')
      .sort({ section: 1, tableNumber: 1 });

    res.json({ tables });
  } catch (error) {
    console.error('Get tables error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/tables
// @desc    Create a new table
// @access  Private (Manager/Admin)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { tableNumber, capacity, section, notes } = req.body;

    // Check if table number already exists
    const existingTable = await Table.findOne({ tableNumber });
    if (existingTable) {
      return res.status(400).json({ message: 'Table number already exists' });
    }

    const table = new Table({
      tableNumber,
      capacity,
      section,
      notes
    });

    await table.save();
    res.status(201).json({ message: 'Table created', table });
  } catch (error) {
    console.error('Create table error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/tables/:id
// @desc    Update a table
// @access  Private (Manager/Admin)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { capacity, section, status, notes } = req.body;

    const table = await Table.findByIdAndUpdate(
      req.params.id,
      { capacity, section, status, notes },
      { new: true }
    );

    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    res.json({ message: 'Table updated', table });
  } catch (error) {
    console.error('Update table error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/tables/:id/status
// @desc    Update table status
// @access  Private
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status, currentOrder } = req.body;

    const table = await Table.findByIdAndUpdate(
      req.params.id,
      { status, currentOrder },
      { new: true }
    ).populate('currentOrder', 'orderNumber total');

    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    // Emit socket event for real-time floor plan updates
    if (req.io) {
      req.io.emit('tableStatusUpdated', table);
    }

    res.json({ message: 'Table status updated', table });
  } catch (error) {
    console.error('Update table status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/tables/:id
// @desc    Delete a table
// @access  Private (Admin)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);

    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    res.json({ message: 'Table deleted' });
  } catch (error) {
    console.error('Delete table error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/tables/summary
// @desc    Get table occupancy summary
// @access  Private
router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const summary = await Table.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          tables: { $push: '$tableNumber' }
        }
      }
    ]);

    const totalCapacity = await Table.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: '$capacity' }
        }
      }
    ]);

    res.json({
      byStatus: summary,
      totalCapacity: totalCapacity[0]?.total || 0
    });
  } catch (error) {
    console.error('Get table summary error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
