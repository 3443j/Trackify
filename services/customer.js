class CustomerService {
  constructor(db) {
    this.db = db;
  }

  async getAll() {
    return await this.db.all(`
      SELECT * FROM customers 
      WHERE is_active = 1 
      ORDER BY name ASC
    `);
  }

  async getById(id) {
    return await this.db.get(
      'SELECT * FROM customers WHERE id = ?',
      [id]
    );
  }

  async create(customerData) {
    const { name, email, phone, address, notes } = customerData;

    if (!name) {
      throw new Error('Customer name is required');
    }

    const result = await this.db.run(
      `INSERT INTO customers (name, email, phone, address, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [name, email || null, phone || null, address || null, notes || null]
    );

    // Log audit
    await this.db.logAudit(
      null,
      'CREATE',
      'customers',
      result.lastID,
      null,
      customerData,
      `Customer created: ${name}`
    );

    return { id: result.lastID, ...customerData };
  }

  async update(id, customerData) {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error('Customer not found');
    }

    const { name, email, phone, address, notes } = customerData;

    await this.db.run(
      `UPDATE customers SET
         name = ?, email = ?, phone = ?, address = ?, notes = ?, 
         updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, email, phone, address, notes, id]
    );

    // Log audit
    await this.db.logAudit(
      null,
      'UPDATE',
      'customers',
      id,
      existing,
      customerData,
      `Customer updated: ${name}`
    );

    return { id, ...customerData };
  }

  async delete(id) {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error('Customer not found');
    }

    // Soft delete
    await this.db.run(
      'UPDATE customers SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    // Log audit
    await this.db.logAudit(
      null,
      'DELETE',
      'customers',
      id,
      existing,
      null,
      `Customer deleted: ${existing.name}`
    );

    return true;
  }

  async search(query) {
    const searchTerm = `%${query}%`;
    return await this.db.all(`
      SELECT * FROM customers 
      WHERE is_active = 1 AND (
        name LIKE ? OR 
        email LIKE ? OR 
        phone LIKE ?
      )
      ORDER BY name ASC
    `, [searchTerm, searchTerm, searchTerm]);
  }

  async getByPhone(phone) {
    return await this.db.get(
      'SELECT * FROM customers WHERE phone = ? AND is_active = 1',
      [phone]
    );
  }

  async getByEmail(email) {
    return await this.db.get(
      'SELECT * FROM customers WHERE email = ? AND is_active = 1',
      [email]
    );
  }

  async addLoyaltyPoints(customerId, points) {
    const customer = await this.getById(customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    await this.db.run(
      'UPDATE customers SET loyalty_points = loyalty_points + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [points, customerId]
    );

    return { id: customerId, oldPoints: customer.loyalty_points, newPoints: customer.loyalty_points + points };
  }

  async redeemLoyaltyPoints(customerId, points) {
    const customer = await this.getById(customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    if (customer.loyalty_points < points) {
      throw new Error('Insufficient loyalty points');
    }

    await this.db.run(
      'UPDATE customers SET loyalty_points = loyalty_points - ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [points, customerId]
    );

    return { id: customerId, oldPoints: customer.loyalty_points, newPoints: customer.loyalty_points - points };
  }

  async getTopCustomers(limit = 10) {
    return await this.db.all(`
      SELECT * FROM customers 
      WHERE is_active = 1 
      ORDER BY total_purchases DESC 
      LIMIT ?
    `, [limit]);
  }

  async getCustomerStats(customerId) {
    const customer = await this.getById(customerId);
    if (!customer) {
      return null;
    }

    const purchaseHistory = await this.db.all(`
      SELECT s.*, COUNT(si.id) as item_count
      FROM sales s
      LEFT JOIN sale_items si ON s.id = si.sale_id
      WHERE s.customer_id = ?
      GROUP BY s.id
      ORDER BY s.created_at DESC
      LIMIT 20
    `, [customerId]);

    return {
      ...customer,
      purchaseHistory
    };
  }
}

module.exports = CustomerService;
