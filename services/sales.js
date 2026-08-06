class SalesService {
  constructor(db) {
    this.db = db;
  }

  generateInvoiceNumber() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `INV-${year}${month}${day}-${random}`;
  }

  async create(saleData) {
    const {
      customerId,
      userId,
      items,
      subtotal,
      tax,
      discount,
      total,
      paymentMethod,
      amountPaid,
      notes
    } = saleData;

    if (!items || items.length === 0) {
      throw new Error('At least one item is required');
    }

    // Start transaction
    const invoiceNumber = this.generateInvoiceNumber();
    const changeDue = amountPaid ? amountPaid - total : 0;

    // Create sale record
    const saleResult = await this.db.run(
      `INSERT INTO sales (invoice_number, customer_id, user_id, subtotal, tax, 
         discount, total, payment_method, amount_paid, change_due, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoiceNumber, customerId || null, userId, subtotal, tax || 0, 
       discount || 0, total, paymentMethod || 'cash', amountPaid || null, changeDue, notes || null]
    );

    const saleId = saleResult.lastID;

    // Create sale items and update product quantities
    for (const item of items) {
      await this.db.run(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, total_price)
         VALUES (?, ?, ?, ?, ?)`,
        [saleId, item.productId, item.quantity, item.unitPrice, item.totalPrice]
      );

      // Update product quantity
      await this.db.run(
        'UPDATE products SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [item.quantity, item.productId]
      );
    }

    // Update customer loyalty points if applicable
    if (customerId) {
      const pointsEarned = Math.floor(total / 10); // 1 point per $10
      await this.db.run(
        `UPDATE customers SET 
           loyalty_points = loyalty_points + ?, 
           total_purchases = total_purchases + ?,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [pointsEarned, total, customerId]
      );
    }

    // Log audit
    await this.db.logAudit(
      userId,
      'CREATE',
      'sales',
      saleId,
      null,
      saleData,
      `Sale created: ${invoiceNumber}`
    );

    return {
      id: saleId,
      invoiceNumber,
      ...saleData,
      changeDue
    };
  }

  async getAll() {
    return await this.db.all(`
      SELECT s.*, 
             u.username as cashier_name,
             c.name as customer_name
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN customers c ON s.customer_id = c.id
      ORDER BY s.created_at DESC
    `);
  }

  async getById(id) {
    const sale = await this.db.get(`
      SELECT s.*, 
             u.username as cashier_name,
             u.full_name as cashier_full_name,
             c.name as customer_name,
             c.phone as customer_phone,
             c.email as customer_email
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE s.id = ?
    `, [id]);

    if (!sale) {
      return null;
    }

    // Get sale items
    const items = await this.db.all(`
      SELECT si.*, p.name as product_name, p.sku, p.barcode
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      WHERE si.sale_id = ?
    `, [id]);

    return {
      ...sale,
      items
    };
  }

  async getByDateRange(startDate, endDate) {
    return await this.db.all(`
      SELECT s.*, 
             u.username as cashier_name,
             c.name as customer_name
      FROM sales s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN customers c ON s.customer_id = c.id
      WHERE DATE(s.created_at) BETWEEN DATE(?) AND DATE(?)
      ORDER BY s.created_at DESC
    `, [startDate, endDate]);
  }

  async hold(saleData) {
    const { userId, cartData, customerId, notes } = saleData;

    const result = await this.db.run(
      `INSERT INTO held_sales (user_id, cart_data, customer_id, notes)
       VALUES (?, ?, ?, ?)`,
      [userId, JSON.stringify(cartData), customerId || null, notes || null]
    );

    await this.db.logAudit(
      userId,
      'HOLD',
      'held_sales',
      result.lastID,
      null,
      saleData,
      'Sale held'
    );

    return { id: result.lastID, ...saleData };
  }

  async resume(id) {
    const heldSale = await this.db.get(
      'SELECT * FROM held_sales WHERE id = ?',
      [id]
    );

    if (!heldSale) {
      throw new Error('Held sale not found');
    }

    const cartData = JSON.parse(heldSale.cart_data);

    // Delete from held sales
    await this.db.run('DELETE FROM held_sales WHERE id = ?', [id]);

    return {
      id: heldSale.id,
      cartData,
      customerId: heldSale.customer_id,
      notes: heldSale.notes,
      createdAt: heldSale.created_at
    };
  }

  async getHeld() {
    return await this.db.all(`
      SELECT h.*, 
             u.username as cashier_name,
             c.name as customer_name
      FROM held_sales h
      LEFT JOIN users u ON h.user_id = u.id
      LEFT JOIN customers c ON h.customer_id = c.id
      ORDER BY h.created_at DESC
    `);
  }

  async createReturn(returnData) {
    const { saleId, productId, quantity, reason, refundAmount, processedBy } = returnData;

    // Verify the original sale
    const sale = await this.db.get('SELECT * FROM sales WHERE id = ?', [saleId]);
    if (!sale) {
      throw new Error('Original sale not found');
    }

    // Check if already returned
    const existingReturn = await this.db.get(
      'SELECT SUM(quantity) as total_returned FROM returns WHERE sale_id = ? AND product_id = ?',
      [saleId, productId]
    );

    // Get original item quantity
    const originalItem = await this.db.get(
      'SELECT * FROM sale_items WHERE sale_id = ? AND product_id = ?',
      [saleId, productId]
    );

    if (!originalItem) {
      throw new Error('Item not found in original sale');
    }

    const totalReturned = existingReturn ? existingReturn.total_returned : 0;
    if (totalReturned + quantity > originalItem.quantity) {
      throw new Error('Return quantity exceeds original purchase');
    }

    // Create return record
    const result = await this.db.run(
      `INSERT INTO returns (sale_id, product_id, quantity, reason, refund_amount, status, processed_by)
       VALUES (?, ?, ?, ?, ?, 'approved', ?)`,
      [saleId, productId, quantity, reason || null, refundAmount, processedBy]
    );

    // Update product quantity (add back to inventory)
    await this.db.run(
      'UPDATE products SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [quantity, productId]
    );

    // Log audit
    await this.db.logAudit(
      processedBy,
      'CREATE',
      'returns',
      result.lastID,
      null,
      returnData,
      `Return processed for sale ${saleId}`
    );

    return { id: result.lastID, ...returnData };
  }

  async getReturns() {
    return await this.db.all(`
      SELECT r.*, 
             s.invoice_number,
             p.name as product_name,
             u.username as processed_by_name
      FROM returns r
      JOIN sales s ON r.sale_id = s.id
      JOIN products p ON r.product_id = p.id
      LEFT JOIN users u ON r.processed_by = u.id
      ORDER BY r.created_at DESC
    `);
  }
}

module.exports = SalesService;
