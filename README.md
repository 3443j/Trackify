# Offline POS System

A complete offline Point of Sale (POS) system built with Electron for desktop environments. Perfect for shops, stores, and supermarkets that need a reliable offline solution.

## Features

### Core POS Functionality
- ✅ **Offline Operation** - Works without internet connection
- ✅ **Product Management** - Add, edit, delete products with barcode support
- ✅ **Inventory Tracking** - Real-time stock management with low stock alerts
- ✅ **Sales Processing** - Fast checkout with multiple payment methods
- ✅ **Customer Profiles** - Track customers with loyalty points
- ✅ **Barcode Scanning** - Quick product lookup via barcode scanner
- ✅ **Hold & Resume Sales** - Put sales on hold and resume later
- ✅ **Receipt Printing** - Generate and print receipts (PDF format)
- ✅ **Reprint Receipts** - Reprint past receipts and invoices

### Security & Data Management
- ✅ **User Authentication** - Login/signup with role-based access
- ✅ **Password Hashing** - Secure password storage with bcrypt
- ✅ **Audit Logging** - Complete audit trail of all actions
- ✅ **Data Export** - Export receipts and audit logs to PDF/CSV
- ✅ **Local Database** - SQLite for reliable offline data storage

### Admin Dashboard
- ✅ **Low Stock Alerts** - Visual warnings for low inventory
- ✅ **Reports & Analytics** - Daily, monthly, and custom reports
- ✅ **Cashier Performance** - Track sales by cashier
- ✅ **Product Performance** - Best/worst selling products
- ✅ **Profit Reports** - Revenue, costs, and profit margins
- ✅ **User Management** - Manage staff accounts

### Customer Features
- ✅ **Customer Database** - Store customer information
- ✅ **Loyalty Points** - Automatic points accumulation
- ✅ **Purchase History** - Track customer purchases
- ✅ **Quick Search** - Find customers by name, phone, or email

### Returns Management
- ✅ **Process Returns** - Handle customer returns easily
- ✅ **Refund Tracking** - Track refund amounts
- ✅ **Inventory Update** - Automatically restock returned items

## Technology Stack

- **Runtime**: Electron (Cross-platform desktop app)
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js
- **Database**: SQLite3
- **Security**: bcryptjs (password hashing), jsonwebtoken (authentication)
- **PDF Generation**: PDFKit (receipts and invoices)

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm (comes with Node.js)

### Setup Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Run in development mode**
   ```bash
   npm start
   ```

3. **Build for production**
   ```bash
   npm run build
   ```

## Usage Guide

### First Time Setup

1. **Launch the application** - Run `npm start`
2. **Create Admin Account** - Click "Sign Up", fill details, select "Admin" role
3. **Login** - Enter username and password

### Adding Products

1. Navigate to **Products** from sidebar
2. Click **"+ Add Product"**
3. Fill in: Name, Price, SKU, Barcode, Category, Stock levels
4. Click **"Save Product"**

### Making a Sale

1. Go to **POS Terminal**
2. Search products or scan barcode
3. Click products to add to cart
4. Select customer (optional)
5. Enter amount paid
6. Select payment method
7. Click **"Complete Sale"**
8. Print receipt

### Key Features

- **Hold Sale**: Save current cart and resume later
- **Low Stock Alerts**: Warning badge when inventory is low
- **Reports**: View daily/monthly sales analytics
- **Returns**: Process customer returns with refunds
- **Audit Log**: Track all system actions (admin only)

## Building for Distribution

```bash
# Windows - Creates .exe installer
npm run build

# macOS - Creates .dmg file  
npm run build

# Linux - Creates AppImage
npm run build
```

## Database Location

SQLite database stored in user data directory:
- **Windows**: `%APPDATA%/pos_database.db`
- **macOS**: `~/Library/Application Support/pos_database.db`
- **Linux**: `~/.config/pos_database.db`

## Security Best Practices

1. Use strong passwords for all accounts
2. Regular backups of the database file
3. Limit admin access to trusted personnel
4. Review audit logs regularly

## Troubleshooting

**Application won't start?**
- Ensure Node.js v16+ is installed
- Run `npm install` to get dependencies
- Check console for errors

**Database errors?**
- Verify app has write permissions
- Check user data directory exists

## License

MIT License

---

**Version**: 1.0.0
