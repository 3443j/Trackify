import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './context/store';
import Login from './pages/Login';
import POS from './pages/POS';

// Placeholder components for other pages
const Dashboard = () => <div className="p-8"><h1 className="text-3xl font-bold">Dashboard - Coming Soon</h1></div>;
const Kitchen = () => <div className="p-8"><h1 className="text-3xl font-bold">Kitchen Display - Coming Soon</h1></div>;
const Orders = () => <div className="p-8"><h1 className="text-3xl font-bold">Orders - Coming Soon</h1></div>;
const Tables = () => <div className="p-8"><h1 className="text-3xl font-bold">Table Management - Coming Soon</h1></div>;
const Menu = () => <div className="p-8"><h1 className="text-3xl font-bold">Menu Management - Coming Soon</h1></div>;

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/pos" replace />;
  }

  return children;
};

function App() {
  const { isAuthenticated } = useAuthStore();

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={!isAuthenticated ? <Login /> : <Navigate to="/pos" replace />} 
        />
        <Route 
          path="/pos" 
          element={
            <ProtectedRoute>
              <POS />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/kitchen" 
          element={
            <ProtectedRoute allowedRoles={['kitchen', 'manager', 'admin']}>
              <Kitchen />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/orders" 
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/tables" 
          element={
            <ProtectedRoute>
              <Tables />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/menu" 
          element={
            <ProtectedRoute allowedRoles={['admin', 'manager']}>
              <Menu />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/" 
          element={
            <Navigate to={isAuthenticated ? '/pos' : '/login'} replace /> 
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;
