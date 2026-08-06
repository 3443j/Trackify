class ProductService {
  constructor(db) {
    this.db = db;
  }

  async getAll() {
    return await this.db.all(`
      SELECT * FROM products 
      WHERE is_active = 1 
      ORDER BY name ASC
    `);
  }

  async getById(id) {
    return await this.db.get(
      'SELECT * FROM products WHERE id = ?',
      [id]
    );
  }

  async getByBarcode(barcode) {
    return await this.db.get(
      'SELECT * FROM products WHERE barcode = ? AND is_active = 1',
      [barcode]
    );
  }

  async create(productData) {
    const {
      name, description, sku, barcode, category,
      price, costPrice, quantity, minStockLevel, unit, supplier
    } = productData;

    if (!name || !price) {
      throw new Error('Name and price are required');
    }

    const result = await this.db.run(
      `INSERT INTO products (name, description, sku, barcode, category, 
         price, cost_price, quantity, min_stock_level, unit, supplier)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, description || null, sku || null, barcode || null, category || null,
       price, costPrice || null, quantity || 0, minStockLevel || 5, unit || 'pcs', supplier || null]
    );

    // Log audit
    await this.db.logAudit(
      null,
      'CREATE',
      'products',
      result.lastID,
      null,
      productData,
      `Product created: ${name}`
    );

    return { id: result.lastID, ...productData };
  }

  async update(id, productData) {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error('Product not found');
    }

    const {
      name, description, sku, barcode, category,
      price, costPrice, quantity, minStockLevel, unit, supplier
    } = productData;

    await this.db.run(
      `UPDATE products SET
         name = ?, description = ?, sku = ?, barcode = ?, category = ?,
         price = ?, cost_price = ?, quantity = ?, min_stock_level = ?, 
         unit = ?, supplier = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [name, description, sku, barcode, category,
       price, costPrice, quantity, minStockLevel, unit, supplier, id]
    );

    // Log audit
    await this.db.logAudit(
      null,
      'UPDATE',
      'products',
      id,
      existing,
      productData,
      `Product updated: ${name}`
    );

    return { id, ...productData };
  }

  async delete(id) {
    const existing = await this.getById(id);
    if (!existing) {
      throw new Error('Product not found');
    }

    // Soft delete
    await this.db.run(
      'UPDATE products SET is_active = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [id]
    );

    // Log audit
    await this.db.logAudit(
      null,
      'DELETE',
      'products',
      id,
      existing,
      null,
      `Product deleted: ${existing.name}`
    );

    return true;
  }

  async search(query) {
    const searchTerm = `%${query}%`;
    return await this.db.all(`
      SELECT * FROM products 
      WHERE is_active = 1 AND (
        name LIKE ? OR 
        sku LIKE ? OR 
        barcode LIKE ? OR 
        category LIKE ? OR
        description LIKE ?
      )
      ORDER BY name ASC
    `, [searchTerm, searchTerm, searchTerm, searchTerm, searchTerm]);
  }

  async getLowStock(threshold = 10) {
    return await this.db.all(`
      SELECT * FROM products 
      WHERE is_active = 1 AND quantity <= min_stock_level
      ORDER BY quantity ASC
    `);
  }

  async updateQuantity(id, quantityChange) {
    const product = await this.getById(id);
    if (!product) {
      throw new Error('Product not found');
    }

    const newQuantity = product.quantity + quantityChange;
    if (newQuantity < 0) {
      throw new Error('Insufficient stock');
    }

    await this.db.run(
      'UPDATE products SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newQuantity, id]
    );

    return { id, oldQuantity: product.quantity, newQuantity };
  }

  async getCategories() {
    const rows = await this.db.all(`
      SELECT DISTINCT category FROM products 
      WHERE is_active = 1 AND category IS NOT NULL
      ORDER BY category ASC
    `);
    return rows.map(r => r.category);
  }

  async getCategoryStats() {
    return await this.db.all(`
      SELECT category, 
             COUNT(*) as product_count,
             SUM(quantity) as total_quantity,
             SUM(price * quantity) as total_value
      FROM products 
      WHERE is_active = 1 AND category IS NOT NULL
      GROUP BY category
    `);
  }
}

module.exports = ProductService;
