class ReportService {
  constructor(db) {
    this.db = db;
  }

  async getDailySales(date) {
    const startOfDay = `${date} 00:00:00`;
    const endOfDay = `${date} 23:59:59`;

    const sales = await this.db.all(`
      SELECT * FROM sales
      WHERE DATE(created_at) = DATE(?)
      AND status = 'completed'
    `, [date]);

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalTransactions = sales.length;
    const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0;

    // Get sales by payment method
    const paymentMethods = await this.db.all(`
      SELECT payment_method, COUNT(*) as count, SUM(total) as total
      FROM sales
      WHERE DATE(created_at) = DATE(?)
      AND status = 'completed'
      GROUP BY payment_method
    `, [date]);

    // Get top products
    const topProducts = await this.db.all(`
      SELECT p.name, p.sku, SUM(si.quantity) as quantity_sold, 
             SUM(si.total_price) as revenue
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON si.sale_id = s.id
      WHERE DATE(s.created_at) = DATE(?)
      AND s.status = 'completed'
      GROUP BY si.product_id
      ORDER BY quantity_sold DESC
      LIMIT 10
    `, [date]);

    // Hourly breakdown
    const hourlySales = await this.db.all(`
      SELECT strftime('%H', created_at) as hour, 
             COUNT(*) as transactions,
             SUM(total) as revenue
      FROM sales
      WHERE DATE(created_at) = DATE(?)
      AND status = 'completed'
      GROUP BY hour
      ORDER BY hour
    `, [date]);

    return {
      date,
      totalSales,
      totalTransactions,
      averageTransaction,
      paymentMethods,
      topProducts,
      hourlySales,
      sales
    };
  }

  async getMonthlySales(month, year) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = `${year}-${String(month).padStart(2, '0')}-31`;

    const sales = await this.db.all(`
      SELECT * FROM sales
      WHERE DATE(created_at) BETWEEN ? AND ?
      AND status = 'completed'
    `, [startDate, endDate]);

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalTransactions = sales.length;
    const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0;

    // Daily breakdown
    const dailySales = await this.db.all(`
      SELECT DATE(created_at) as date,
             COUNT(*) as transactions,
             SUM(total) as revenue
      FROM sales
      WHERE DATE(created_at) BETWEEN ? AND ?
      AND status = 'completed'
      GROUP BY DATE(created_at)
      ORDER BY date
    `, [startDate, endDate]);

    // Top products for the month
    const topProducts = await this.db.all(`
      SELECT p.name, p.sku, p.category,
             SUM(si.quantity) as quantity_sold,
             SUM(si.total_price) as revenue
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON si.sale_id = s.id
      WHERE DATE(s.created_at) BETWEEN ? AND ?
      AND s.status = 'completed'
      GROUP BY si.product_id
      ORDER BY revenue DESC
      LIMIT 20
    `, [startDate, endDate]);

    // Category performance
    const categoryPerformance = await this.db.all(`
      SELECT p.category,
             COUNT(DISTINCT s.id) as transactions,
             SUM(si.quantity) as quantity_sold,
             SUM(si.total_price) as revenue
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON si.sale_id = s.id
      WHERE DATE(s.created_at) BETWEEN ? AND ?
      AND s.status = 'completed'
      AND p.category IS NOT NULL
      GROUP BY p.category
      ORDER BY revenue DESC
    `, [startDate, endDate]);

    return {
      month,
      year,
      totalSales,
      totalTransactions,
      averageTransaction,
      dailySales,
      topProducts,
      categoryPerformance
    };
  }

  async getProductPerformance(startDate, endDate) {
    const products = await this.db.all(`
      SELECT p.*,
             COALESCE(SUM(si.quantity), 0) as quantity_sold,
             COALESCE(SUM(si.total_price), 0) as revenue,
             COALESCE((
               SELECT COUNT(*) FROM returns r 
               WHERE r.product_id = p.id 
               AND DATE(r.created_at) BETWEEN ? AND ?
             ), 0) as returns_count
      FROM products p
      LEFT JOIN sale_items si ON p.id = si.product_id
      LEFT JOIN sales s ON si.sale_id = s.id 
        AND DATE(s.created_at) BETWEEN ? AND ?
        AND s.status = 'completed'
      GROUP BY p.id
      HAVING quantity_sold > 0
      ORDER BY revenue DESC
    `, [startDate, endDate, startDate, endDate]);

    const lowStockProducts = await this.db.all(`
      SELECT * FROM products
      WHERE is_active = 1 AND quantity <= min_stock_level
      ORDER BY quantity ASC
    `);

    const outOfStockProducts = await this.db.all(`
      SELECT * FROM products
      WHERE is_active = 1 AND quantity = 0
      ORDER BY name ASC
    `);

    return {
      startDate,
      endDate,
      products,
      lowStockProducts,
      outOfStockProducts
    };
  }

  async getCashierPerformance(startDate, endDate) {
    const cashiers = await this.db.all(`
      SELECT u.id, u.username, u.full_name,
             COUNT(s.id) as total_transactions,
             COALESCE(SUM(s.total), 0) as total_sales,
             COALESCE(AVG(s.total), 0) as average_transaction,
             COUNT(DISTINCT DATE(s.created_at)) as days_worked
      FROM users u
      LEFT JOIN sales s ON u.id = s.user_id 
        AND DATE(s.created_at) BETWEEN ? AND ?
        AND s.status = 'completed'
      WHERE u.role IN ('cashier', 'admin')
      GROUP BY u.id
      ORDER BY total_sales DESC
    `, [startDate, endDate]);

    // Returns processed by each cashier
    const returnsProcessed = await this.db.all(`
      SELECT u.id, u.username, COUNT(r.id) as returns_processed
      FROM users u
      LEFT JOIN returns r ON u.id = r.processed_by
        AND DATE(r.created_at) BETWEEN ? AND ?
      WHERE u.role IN ('cashier', 'admin')
      GROUP BY u.id
    `, [startDate, endDate]);

    // Merge data
    const cashierPerformance = cashiers.map(cashier => {
      const returns = returnsProcessed.find(r => r.id === cashier.id);
      return {
        ...cashier,
        returns_processed: returns ? returns.returns_processed : 0
      };
    });

    return {
      startDate,
      endDate,
      cashierPerformance
    };
  }

  async getInventoryValuation() {
    const valuation = await this.db.all(`
      SELECT 
        COUNT(*) as total_products,
        SUM(quantity) as total_units,
        SUM(cost_price * quantity) as total_cost_value,
        SUM(price * quantity) as total_retail_value,
        SUM((price - cost_price) * quantity) as potential_profit
      FROM products
      WHERE is_active = 1
    `);

    const byCategory = await this.db.all(`
      SELECT category,
             COUNT(*) as product_count,
             SUM(quantity) as total_units,
             SUM(cost_price * quantity) as cost_value,
             SUM(price * quantity) as retail_value
      FROM products
      WHERE is_active = 1 AND category IS NOT NULL
      GROUP BY category
      ORDER BY retail_value DESC
    `);

    return {
      summary: valuation[0],
      byCategory
    };
  }

  async getProfitReport(startDate, endDate) {
    const grossRevenue = await this.db.get(`
      SELECT COALESCE(SUM(total), 0) as total
      FROM sales
      WHERE DATE(created_at) BETWEEN ? AND ?
      AND status = 'completed'
    `, [startDate, endDate]);

    const costOfGoodsSold = await this.db.get(`
      SELECT COALESCE(SUM(si.quantity * p.cost_price), 0) as total
      FROM sale_items si
      JOIN products p ON si.product_id = p.id
      JOIN sales s ON si.sale_id = s.id
      WHERE DATE(s.created_at) BETWEEN ? AND ?
      AND s.status = 'completed'
    `, [startDate, endDate]);

    const refunds = await this.db.get(`
      SELECT COALESCE(SUM(refund_amount), 0) as total
      FROM returns
      WHERE DATE(created_at) BETWEEN ? AND ?
      AND status = 'approved'
    `, [startDate, endDate]);

    const netRevenue = grossRevenue.total - refunds.total;
    const grossProfit = netRevenue - costOfGoodsSold.total;
    const profitMargin = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;

    return {
      startDate,
      endDate,
      grossRevenue: grossRevenue.total,
      refunds: refunds.total,
      netRevenue,
      costOfGoodsSold: costOfGoodsSold.total,
      grossProfit,
      profitMargin
    };
  }
}

module.exports = ReportService;
