import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../context/store';
import { authAPI } from '../utils/api';
import toast, { Toaster } from 'react-hot-toast';

const Login = () => {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    pin: ''
  });
  const [loginMode, setLoginMode] = useState('password'); // 'password' or 'pin'
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const credentials = loginMode === 'pin' 
        ? { username: formData.username, pin: formData.pin }
        : { username: formData.username, password: formData.password };

      const response = await authAPI.login(credentials);
      
      login(response.data.user, response.data.token);
      localStorage.setItem('token', response.data.token);
      
      toast.success(`Welcome back, ${response.data.user.firstName}!`);
      
      // Redirect based on role
      const role = response.data.user.role;
      if (role === 'admin' || role === 'manager') {
        navigate('/dashboard');
      } else if (role === 'kitchen') {
        navigate('/kitchen');
      } else {
        navigate('/pos');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-red-900 flex items-center justify-center p-4">
      <Toaster position="top-center" />
      
      <div className="w-full max-w-md">
        {/* Logo/Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-2">🍽️</h1>
          <h2 className="text-3xl font-bold text-white">Restaurant POS</h2>
          <p className="text-slate-300 mt-2">Sign in to your account</p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Username Input */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Username or Email
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                placeholder="Enter your username"
                required
              />
            </div>

            {/* Login Mode Toggle */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLoginMode('password')}
                className={`flex-1 py-2 rounded-lg font-medium transition-all ${
                  loginMode === 'password'
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Password
              </button>
              <button
                type="button"
                onClick={() => setLoginMode('pin')}
                className={`flex-1 py-2 rounded-lg font-medium transition-all ${
                  loginMode === 'pin'
                    ? 'bg-red-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                PIN
              </button>
            </div>

            {/* Password or PIN Input */}
            {loginMode === 'password' ? (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all"
                  placeholder="Enter your password"
                  required
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  PIN Code
                </label>
                <input
                  type="password"
                  value={formData.pin}
                  onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                  maxLength="4"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all text-center text-2xl tracking-widest"
                  placeholder="••••"
                  required
                />
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-6 p-4 bg-slate-50 rounded-lg">
            <p className="text-xs text-slate-600 font-medium mb-2">Demo Credentials:</p>
            <div className="text-xs text-slate-500 space-y-1">
              <p>Admin: admin / admin123</p>
              <p>Manager: manager1 / manager123</p>
              <p>Server: server1 / server123</p>
              <p>Kitchen: kitchen1 / kitchen123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
