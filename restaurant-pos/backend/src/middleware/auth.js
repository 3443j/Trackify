const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ message: 'No authentication token, access denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'User not found or inactive' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: `Access denied. Required roles: ${roles.join(', ')}` 
      });
    }

    next();
  };
};

const permissionMiddleware = (module, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    if (req.user.role === 'admin') {
      return next();
    }

    const permission = req.user.permissions?.find(p => p.module === module);
    
    if (!permission) {
      return res.status(403).json({ message: 'No permissions for this module' });
    }

    if (action === 'view' && !permission.canView) {
      return res.status(403).json({ message: 'No view permission' });
    }
    if (action === 'create' && !permission.canCreate) {
      return res.status(403).json({ message: 'No create permission' });
    }
    if (action === 'edit' && !permission.canEdit) {
      return res.status(403).json({ message: 'No edit permission' });
    }
    if (action === 'delete' && !permission.canDelete) {
      return res.status(403).json({ message: 'No delete permission' });
    }

    next();
  };
};

module.exports = {
  authMiddleware,
  roleMiddleware,
  permissionMiddleware
};
