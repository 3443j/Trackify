# POS Desktop Application

A complete offline Point of Sale (POS) system built with Electron for Windows, macOS, and Linux. Perfect for shops, stores, and supermarkets.

## Features

### Core POS Functionality
- ✅ **Offline Operation** - Works without internet connection using local SQLite database
- ✅ **Product Search** - Search by name, barcode, or SKU
- ✅ **Barcode Scanning** - USB barcode scanner support (acts as keyboard input)
- ✅ **Shopping Cart** - Add/remove items, adjust quantities
- ✅ **Multiple Payment Methods** - Cash, Card, Mobile Payment
- ✅ **Discount & Tax** - Configurable discounts and automatic tax calculation
- ✅ **Hold/Resume Sales** - Pause transactions and resume later
- ✅ **Customer Selection** - Link sales to customer profiles

### Inventory Management
- ✅ **Product Management** - Add, edit, delete products
- ✅ **Stock Tracking** - Real-time inventory updates
- ✅ **Low Stock Alerts** - Visual warnings for low inventory
- ✅ **Categories** - Organize products by category
- ✅ **Barcode/SKU Support** - Full product identification

### Sales & Returns
- ✅ **Complete Sales** - Process transactions with receipts
- ✅ **Receipt Printing** - Browser print dialog integration
- ✅ **PDF Export** - Export receipts to PDF
- ✅ **Reprint Receipts** - Access and reprint past sales
- ✅ **Return Processing** - Handle customer returns with stock restoration

### Security & User Management
- ✅ **Login/Signup** - Secure authentication system
- ✅ **Role-Based Access** - Admin, Manager, Cashier roles
- ✅ **Password Hashing** - bcrypt encryption for passwords
- ✅ **Audit Logging** - Complete activity tracking
- ✅ **Cash Sessions** - Track cash drawer openings/closings

### Reports & Analytics
- ✅ **Sales Reports** - Filter by date range
- ✅ **Product Analytics** - Top selling products
- ✅ **CSV Export** - Export data for external analysis
- ✅ **Dashboard Stats** - Revenue, discounts, tax summaries

### Customer Management
- ✅ **Customer Profiles** - Store customer information
- ✅ **Loyalty Points** - Automatic points accumulation
- ✅ **Contact Details** - Email, phone, address storage

## Installation

### Prerequisites
- Node.js 16+ (https://nodejs.org/)
- npm or yarn

### Setup Steps

1. **Navigate to the project directory:**
```bash
cd pos-desktop-app
```

2. **Install dependencies:**
```bash
npm install
```

3. **Run the application in development mode:**
```bash
npm start
```

### Default Login Credentials
- **Username:** admin
- **Password:** admin123

## Building for Production

### Build for All Platforms
```bash
npm run build
```

### Build for Specific Platform

**Windows:**
```bash
npm run build:win
```

**macOS:**
```bash
npm run build:mac
```

**Linux:**
```bash
npm run build:linux
```

Built applications will be in the `dist/` folder.

## Project Structure

```
pos-desktop-app/
├── src/
│   ├── main.js          # Electron main process
│   └── preload.js       # Preload script for IPC
├── public/
│   ├── index.html       # Main HTML file
│   ├── css/
│   │   └── style.css    # Application styles
│   └── js/
│       └── app.js       # Frontend JavaScript
├── assets/              # App icons and resources
├── package.json         # Dependencies and build config
└── README.md           # This file
```

## Database

The application uses SQLite (better-sqlite3) for local data storage. The database file is stored in the user's data directory:

- **Windows:** `%APPDATA%/POS System/pos_database.db`
- **macOS:** `~/Library/Application Support/POS System/pos_database.db`
- **Linux:** `~/.config/POS System/pos_database.db`

### Database Tables
- `users` - User accounts and authentication
- `customers` - Customer profiles
- `categories` - Product categories
- `products` - Product inventory
- `sales` - Sales transactions
- `sale_items` - Individual sale line items
- `returns` - Product returns
- `return_items` - Individual return line items
- `held_sales` - Paused transactions
- `audit_log` - Activity logging
- `cash_sessions` - Cash drawer sessions

## Usage Guide

### Making a Sale
1. Navigate to POS Terminal
2. Search or scan products (barcode scanners work as keyboard input)
3. Click products to add to cart
4. Adjust quantities using +/- buttons
5. Select customer (optional)
6. Apply discount if needed
7. Click Checkout
8. Select payment method and enter amount
9. Complete sale and view/print receipt

### Managing Inventory
1. Go to Inventory section
2. Click "+ Add Product" to create new products
3. Fill in product details including barcode/SKU
4. Edit existing products by clicking "Edit"
5. Delete products (Admin/Manager only)
6. Use search and filters to find products
7. Click "Low Stock Alert" to see items needing reorder

### Processing Returns
1. Go to Returns section
2. Enter invoice number
3. Click Search
4. Select items being returned
5. Enter return reason
6. Click Process Return
7. Stock is automatically restored

### Hold/Resume Sales
1. In POS Terminal, click "Hold Sale"
2. Enter optional notes
3. Sale is saved for later
4. Click "Resume Sale" to view held sales
5. Select and resume any held transaction

### Generating Reports
1. Go to Reports section
2. Select date range
3. Click Generate Report
4. View sales statistics and top products
5. Export data to CSV if needed

### Viewing Audit Log
1. Go to Audit Log section (Admin/Manager only)
2. Select date range
3. Click Filter
4. View all system activities
5. Export to CSV for record keeping

## Security Features

- Password hashing with bcrypt (10 rounds)
- Role-based access control
- Complete audit trail of all actions
- SQL injection prevention (parameterized queries)
- Context isolation in Electron
- No remote code execution

## Barcode Scanner Support

USB barcode scanners work automatically as they emulate keyboard input. Simply:
1. Connect your USB barcode scanner
2. Click in the product search field
3. Scan the barcode
4. Product is automatically found and can be added to cart

## Customization

### Changing Tax Rate
Edit the `updateCartTotals()` function in `public/js/app.js`:
```javascript
const taxRate = 0.1; // Change to your local tax rate (e.g., 0.08 for 8%)
```

### Styling
Modify colors and appearance in `public/css/style.css`. CSS variables at the top allow easy theming:
```css
:root {
    --primary-color: #2563eb;
    --secondary-color: #64748b;
    --success-color: #16a34a;
    --danger-color: #dc2626;
    /* etc. */
}
```

## Troubleshooting

### Application Won't Start
- Ensure Node.js is installed correctly
- Run `npm install` to install dependencies
- Check for error messages in console

### Database Errors
- The database is created automatically on first run
- Location is in user data directory (see Database section)
- Backup regularly for production use

### Build Failures
- Ensure all dependencies are installed: `npm install`
- For Windows builds, you may need Windows Build Tools
- For macOS, ensure you have Xcode Command Line Tools

### Performance Issues
- Large databases may slow down over time
- Regularly export and archive old sales data
- Consider splitting data by year for high-volume stores

## License

MIT License - Feel free to use and modify for your business needs.

## Support

For issues and feature requests, please check the documentation or review the source code. The application is designed to be self-contained and fully functional offline.

---

**Note:** This is an offline-first application. All data is stored locally on the computer where it's installed. For multi-location setups, each location should have its own installation, or you'll need to implement network synchronization separately.
