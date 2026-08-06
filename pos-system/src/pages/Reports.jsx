import React from 'react';
import useStore from '../store/useStore';
import { DollarSign, ShoppingCart, TrendingUp, AlertTriangle } from 'lucide-react';

const Reports = () => {
  const { transactions, getStats, products } = useStore();
  const stats = getStats();

  const formatCurrency = (amount) => {
    return '$' + amount.toFixed(2);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getRecentTransactions = () => {
    return transactions.slice(0, 50);
  };

  const getSalesByCategory = () => {
    const categorySales = {};
    
    transactions.forEach(transaction => {
      transaction.items.forEach(item => {
        const category = item.category || 'Other';
        if (!categorySales[category]) {
          categorySales[category] = { revenue: 0, quantity: 0 };
        }
        categorySales[category].revenue += item.price * item.quantity;
        categorySales[category].quantity += item.quantity;
      });
    });
    
    return Object.entries(categorySales)
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.revenue - a.revenue);
  };

  const categorySales = getSalesByCategory();
  const recentTransactions = getRecentTransactions();

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Reports & Analytics</h1>

      {/* Stats Cards */}
      <div style={styles.statsGrid}>
        <div style={styles.statCard}>
          <div style={styles.statIcon}>
            <DollarSign size={24} />
          </div>
          <div style={styles.statContent}>
            <h3 style={styles.statValue}>{formatCurrency(stats.todayRevenue)}</h3>
            <p style={styles.statLabel}>Today's Revenue</p>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={{...styles.statIcon, backgroundColor: '#e3f2fd'}}>
            <ShoppingCart size={24} color="#1976d2" />
          </div>
          <div style={styles.statContent}>
            <h3 style={styles.statValue}>{stats.todayTransactions}</h3>
            <p style={styles.statLabel}>Today's Transactions</p>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={{...styles.statIcon, backgroundColor: '#e8f5e9'}}>
            <TrendingUp size={24} color="#388e3c" />
          </div>
          <div style={styles.statContent}>
            <h3 style={styles.statValue}>{formatCurrency(stats.totalRevenue)}</h3>
            <p style={styles.statLabel}>Total Revenue</p>
          </div>
        </div>

        <div style={styles.statCard}>
          <div style={{...styles.statIcon, backgroundColor: '#fff3e0'}}>
            <AlertTriangle size={24} color="#f57c00" />
          </div>
          <div style={styles.statContent}>
            <h3 style={styles.statValue}>{stats.lowStockItems}</h3>
            <p style={styles.statLabel}>Low Stock Items</p>
          </div>
        </div>
      </div>

      {/* Category Sales */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Sales by Category</h2>
        <div style={styles.chartContainer}>
          {categorySales.length > 0 ? (
            <div style={styles.barChart}>
              {categorySales.map((item, index) => {
                const maxValue = Math.max(...categorySales.map(c => c.revenue));
                const percentage = (item.revenue / maxValue) * 100;
                
                return (
                  <div key={index} style={styles.barItem}>
                    <div style={styles.barLabel}>{item.category}</div>
                    <div style={styles.barWrapper}>
                      <div 
                        style={{
                          ...styles.bar,
                          width: `${percentage}%`,
                          backgroundColor: `hsl(${index * 45}, 70%, 50%)`
                        }}
                      />
                      <span style={styles.barValue}>{formatCurrency(item.revenue)}</span>
                    </div>
                    <div style={styles.barQuantity}>{item.quantity} items sold</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={styles.noData}>No sales data available</p>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Recent Transactions</h2>
        <div style={styles.tableContainer}>
          {recentTransactions.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Date & Time</th>
                  <th>Items</th>
                  <th>Payment Method</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map(transaction => (
                  <tr key={transaction.id}>
                    <td>#{transaction.id.slice(0, 8).toUpperCase()}</td>
                    <td>{formatDate(transaction.date)}</td>
                    <td>{transaction.itemCount} items</td>
                    <td>
                      <span style={styles.paymentBadge}>
                        {transaction.paymentMethod.toUpperCase()}
                      </span>
                    </td>
                    <td><strong>{formatCurrency(transaction.total)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={styles.noData}>No transactions yet</p>
          )}
        </div>
      </div>

      {/* Low Stock Alert */}
      {stats.lowStockItems > 0 && (
        <div style={styles.alertSection}>
          <h2 style={styles.sectionTitle}>Low Stock Alert</h2>
          <div style={styles.alertList}>
            {products.filter(p => p.stock < 10).map(product => (
              <div key={product.id} style={styles.alertItem}>
                <span style={styles.alertProductName}>{product.name}</span>
                <span style={{
                  ...styles.alertStock,
                  color: product.stock === 0 ? '#dc3545' : '#ffc107'
                }}>
                  Only {product.stock} left in stock
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  container: {
    padding: '20px',
    height: 'calc(100vh - 60px)',
    overflowY: 'auto',
  },
  title: {
    fontSize: '24px',
    fontWeight: 'bold',
    marginBottom: '30px',
    color: '#333',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '30px',
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '24px',
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  statIcon: {
    width: '60px',
    height: '60px',
    borderRadius: '12px',
    backgroundColor: '#e3f2fd',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statContent: {
    flex: '1',
  },
  statValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '4px',
  },
  statLabel: {
    fontSize: '14px',
    color: '#666',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '20px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '20px',
    color: '#333',
  },
  chartContainer: {
    padding: '10px 0',
  },
  barChart: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  barItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  barLabel: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#333',
  },
  barWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
  },
  bar: {
    height: '24px',
    borderRadius: '6px',
    minWidth: '50px',
    transition: 'width 0.5s ease',
  },
  barValue: {
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    minWidth: '80px',
  },
  barQuantity: {
    fontSize: '12px',
    color: '#666',
  },
  tableContainer: {
    overflowX: 'auto',
  },
  paymentBadge: {
    padding: '4px 12px',
    backgroundColor: '#e3f2fd',
    color: '#1976d2',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  alertSection: {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  alertList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  alertItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    backgroundColor: '#fff3cd',
    borderRadius: '8px',
  },
  alertProductName: {
    fontWeight: '500',
    color: '#333',
  },
  alertStock: {
    fontWeight: '600',
    fontSize: '14px',
  },
  noData: {
    textAlign: 'center',
    color: '#999',
    padding: '40px 0',
  },
};

export default Reports;
