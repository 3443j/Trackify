import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShoppingCart, Package, BarChart3, Menu } from 'lucide-react';
import useStore from '../store/useStore';

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentPage, setCurrentPage, getCartItemCount } = useStore();
  const cartItemCount = getCartItemCount();

  const navItems = [
    { path: '/', label: 'POS', icon: ShoppingCart },
    { path: '/inventory', label: 'Inventory', icon: Package },
    { path: '/reports', label: 'Reports', icon: BarChart3 },
  ];

  return (
    <div style={styles.layout}>
      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.logo}>
          <ShoppingCart size={32} color="#4a90d9" />
          <h1 style={styles.logoText}>POS System</h1>
        </div>

        <nav style={styles.nav}>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <button
                key={item.path}
                onClick={() => {
                  setCurrentPage(item.path.slice(1) || 'pos');
                  navigate(item.path);
                }}
                style={{
                  ...styles.navItem,
                  backgroundColor: isActive ? '#4a90d9' : 'transparent',
                  color: isActive ? 'white' : '#666'
                }}
              >
                <Icon size={20} />
                <span style={styles.navLabel}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={styles.footer}>
          <div style={styles.cartIndicator}>
            <ShoppingCart size={18} />
            {cartItemCount > 0 && (
              <span style={styles.cartBadge}>{cartItemCount}</span>
            )}
          </div>
          <p style={styles.footerText}>© 2024 POS System</p>
        </div>
      </aside>

      {/* Main Content */}
      <main style={styles.main}>
        {children}
      </main>
    </div>
  );
};

const styles = {
  layout: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#f5f5f5',
  },
  sidebar: {
    width: '260px',
    backgroundColor: 'white',
    borderRight: '1px solid #e0e0e0',
    display: 'flex',
    flexDirection: 'column',
    position: 'fixed',
    height: '100vh',
    overflowY: 'auto',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '24px 20px',
    borderBottom: '1px solid #f0f0f0',
  },
  logoText: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333',
  },
  nav: {
    flex: '1',
    padding: '20px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 16px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s',
    textAlign: 'left',
    fontSize: '14px',
    fontWeight: '500',
  },
  navLabel: {
    flex: '1',
  },
  footer: {
    padding: '20px',
    borderTop: '1px solid #f0f0f0',
  },
  cartIndicator: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '12px',
    backgroundColor: '#f8f9fa',
    borderRadius: '8px',
    marginBottom: '12px',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: '-8px',
    right: '-8px',
    backgroundColor: '#dc3545',
    color: 'white',
    borderRadius: '50%',
    width: '24px',
    height: '24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  footerText: {
    fontSize: '12px',
    color: '#999',
    textAlign: 'center',
  },
  main: {
    flex: '1',
    marginLeft: '260px',
    padding: '20px',
    overflowY: 'auto',
    height: '100vh',
  },
};

export default Layout;
