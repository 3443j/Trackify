const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Table = require('../models/Table');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

// @route   POST /api/orders
// @desc    Create a new order
// @access  Private
router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      tableNumber,
      orderType,
      items,
      subtotal,
      tax,
      discount,
      tip,
      total,
      customer,
      notes
    } = req.body;

    // Validate items
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Order must have at least one item' });
    }

    const order = new Order({
      tableNumber,
      orderType,
      items,
      subtotal,
      tax,
      discount,
      tip,
      total,
      customer,
      notes,
      server: req.user.id
    });

    await order.save();

    // Update table status if dine-in
    if (orderType === 'dine-in' && tableNumber) {
      await Table.findOneAndUpdate(
        { tableNumber },
        { 
          status: 'occupied', 
          currentOrder: order._id 
        }
      );
    }

    // Emit socket event for real-time updates
    if (req.io) {
      req.io.emit('orderCreated', order);
      req.io.to('kitchen').emit('newOrder', order);
    }

    res.status(201).json({ message: 'Order created', order });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/orders
// @desc    Get all orders with filters
// @access  Private
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, orderType, tableNumber, startDate, endDate, page = 1, limit = 20 } = req.query;
    
    let query = {};
    
    if (status) query.status = status;
    if (orderType) query.orderType = orderType;
    if (tableNumber) query.tableNumber = parseInt(tableNumber);
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Role-based filtering
    if (req.user.role === 'server') {
      query.server = req.user.id;
    }

    const orders = await Order.find(query)
      .populate('server', 'firstName lastName username')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Order.countDocuments(query);

    res.json({
      orders,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/orders/:id
// @desc    Get a single order
// @access  Private
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('server', 'firstName lastName username')
      .populate('items.menuItem', 'name price');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({ order });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status
// @access  Private
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status } = req.body;
    
    const updateData = { status, updatedAt: Date.now() };
    
    // Track kitchen display timestamps
    if (status === 'confirmed') {
      updateData['kitchenDisplay.acceptedAt'] = new Date();
    } else if (status === 'preparing') {
      updateData['kitchenDisplay.preparingAt'] = new Date();
    } else if (status === 'ready') {
      updateData['kitchenDisplay.readyAt'] = new Date();
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).populate('server', 'firstName lastName');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Emit socket event
    if (req.io) {
      req.io.emit('orderStatusUpdated', order);
      
      if (status === 'ready') {
        req.io.to('servers').emit('orderReady', order);
      }
    }

    res.json({ message: 'Order status updated', order });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/orders/:id/payment
// @desc    Process payment for an order
// @access  Private
router.put('/:id/payment', authMiddleware, async (req, res) => {
  try {
    const { method, amount, transactionId } = req.body;
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const payment = {
      method,
      amount,
      transactionId,
      status: 'completed',
      processedAt: new Date()
    };

    order.payments.push(payment);
    
    // Check if fully paid
    const totalPaid = order.payments.reduce((sum, p) => sum + p.amount, 0);
    
    if (totalPaid >= order.total) {
      order.status = 'completed';
      
      // Free up table if dine-in
      if (order.orderType === 'dine-in' && order.tableNumber) {
        await Table.findOneAndUpdate(
          { tableNumber: order.tableNumber },
          { status: 'available', currentOrder: null }
        );
      }
    }

    await order.save();

    // Emit socket event
    if (req.io) {
      req.io.emit('paymentProcessed', order);
    }

    res.json({ message: 'Payment processed', order });
  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/orders/:id/cancel
// @desc    Cancel an order
// @access  Private (Manager/Admin)
router.put('/:id/cancel', authMiddleware, roleMiddleware('admin', 'manager'), async (req, res) => {
  try {
    const { reason } = req.body;
    
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { 
        status: 'cancelled', 
        notes: `${order.notes || ''}\nCancelled: ${reason}`,
        updatedAt: Date.now()
      },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Free up table
    if (order.orderType === 'dine-in' && order.tableNumber) {
      await Table.findOneAndUpdate(
        { tableNumber: order.tableNumber },
        { status: 'available', currentOrder: null }
      );
    }

    // Emit socket event
    if (req.io) {
      req.io.emit('orderCancelled', order);
    }

    res.json({ message: 'Order cancelled', order });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/orders/analytics/summary
// @desc    Get order analytics summary
// @access  Private (Manager/Admin)
router.get('/analytics/summary', authMiddleware, roleMiddleware('admin', 'manager'), async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let matchStage = {};
    if (startDate || endDate) {
      matchStage.createdAt = {};
      if (startDate) matchStage.createdAt.$gte = new Date(startDate);
      if (endDate) matchStage.createdAt.$lte = new Date(endDate);
    }
    matchStage.status = { $ne: 'cancelled' };

    const analytics = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$total' },
          averageOrderValue: { $avg: '$total' },
          totalTips: { $sum: '$tip' }
        }
      }
    ]);

    const byOrderType = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$orderType',
          count: { $sum: 1 },
          revenue: { $sum: '$total' }
        }
      }
    ]);

    res.json({
      summary: analytics[0] || { totalOrders: 0, totalRevenue: 0, averageOrderValue: 0, totalTips: 0 },
      byOrderType
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
