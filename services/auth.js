const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

class AuthService {
  constructor(db) {
    this.db = db;
    this.currentUser = null;
    this.JWT_SECRET = process.env.JWT_SECRET || 'pos-secret-key-change-in-production';
  }

  async signup(userData) {
    const { username, password, email, fullName, role = 'cashier' } = userData;

    // Validate input
    if (!username || !password || !email || !fullName) {
      throw new Error('All fields are required');
    }

    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    // Check if user exists
    const existingUser = await this.db.get(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );

    if (existingUser) {
      throw new Error('Username or email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user
    const result = await this.db.run(
      `INSERT INTO users (username, password_hash, email, full_name, role)
       VALUES (?, ?, ?, ?, ?)`,
      [username, passwordHash, email, fullName, role]
    );

    // Log audit
    await this.db.logAudit(
      result.lastID,
      'CREATE',
      'users',
      result.lastID,
      null,
      { username, email, fullName, role },
      'New user registered'
    );

    return { id: result.lastID, username, email, fullName, role };
  }

  async login(credentials) {
    const { username, password } = credentials;

    if (!username || !password) {
      throw new Error('Username and password are required');
    }

    // Find user
    const user = await this.db.get(
      'SELECT * FROM users WHERE username = ? AND is_active = 1',
      [username]
    );

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      this.JWT_SECRET,
      { expiresIn: '8h' }
    );

    // Set current user
    this.currentUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      role: user.role
    };

    // Log audit
    await this.db.logAudit(
      user.id,
      'LOGIN',
      'users',
      user.id,
      null,
      null,
      'User logged in'
    );

    return {
      user: this.currentUser,
      token
    };
  }

  logout() {
    if (this.currentUser) {
      this.db.logAudit(
        this.currentUser.id,
        'LOGOUT',
        'users',
        this.currentUser.id,
        null,
        null,
        'User logged out'
      );
    }
    this.currentUser = null;
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isAuthenticated() {
    return this.currentUser !== null;
  }

  isAdmin() {
    return this.currentUser && this.currentUser.role === 'admin';
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, this.JWT_SECRET);
    } catch (error) {
      return null;
    }
  }
}

module.exports = AuthService;
