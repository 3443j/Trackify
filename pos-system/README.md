# POS System - Desktop Point of Sale

A complete offline desktop POS (Point of Sale) system built with Electron for shops, stores, and supermarkets.

## Features

### Core POS Features
- ✅ **Offline First** - Works without internet connection
- ✅ **Desktop Application** - Native desktop experience on Windows, Mac, and Linux
- ✅ **Product Management** - Add, edit, delete products with barcode support
- ✅ **Inventory Tracking** - Real-time stock management with low stock alerts
- ✅ **Sales Processing** - Fast checkout with cart management
- ✅ **Customer Profiles** - Track customer purchases and information
- ✅ **Returns Management** - Process product returns with refund tracking

### Advanced Features
- 🔐 **User Authentication** - Login/signup with role-based access (Admin/Cashier)
- 📊 **Reports & Analytics** - Sales reports, daily/weekly/monthly analytics
- 📝 **Audit Log** - Complete activity tracking for security
- 🖨️ **Receipt Printing** - Fast receipt printing with thermal printer support
- 📥 **Export Receipts** - Export receipts to PDF/JSON format
- ⏸️ **Hold & Resume Sales** - Put sales on hold and resume later
- 🔍 **Product Search** - Quick search by name, category, or barcode
- 📱 **Barcode Scanning** - Support for barcode scanners
- 🔄 **Reprint Receipts** - Reprint past receipts and invoices
- 👥 **Customer Management** - Full CRM with purchase history
- 📦 **Low Stock Alerts** - Automatic notifications for low inventory
- 🛡️ **Data Security** - Local data storage with audit trails

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm (comes with Node.js)

### Setup Steps

1. **Navigate to the project directory:**
   ```bash
   cd pos-system
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the application:**
   ```bash
   npm start
   ```

### Building for Production

To create distributable packages:

```bash
npm run build
```

This will create:
- Windows: `.exe` installer
- Linux: `.AppImage`
- macOS: `.dmg`

## Usage

### First Time Setup

1. Launch the application
2. Create an admin account using the Sign Up tab
3. Start adding products to your inventory
4. Begin processing sales!

### Daily Operations

#### Adding Products
1. Click "+ Add Product" from POS or Inventory page
2. Enter product details (name, price, stock, barcode)
3. Set minimum stock level for alerts
4. Save

#### Processing Sales
1. Search or scan products to add to cart
2. Adjust quantities as needed
3. Select customer (optional)
4. Click "Checkout"
5. Print or export receipt

#### Managing Inventory
1. Go to Inventory page
2. View all products with stock levels
3. Edit products to update stock
4. Low stock items are highlighted

#### Returns
1. Go to Returns page
2. Enter sale ID
3. Select items to return
4. Process refund

#### Reports
1. Go to Reports page
2. View today's, week's, and month's sales
3. Check low stock alerts
4. Export data as needed

## Data Storage

All data is stored locally in the `data/` directory:
- `users.json` - User accounts
- `products.json` - Product inventory
- `sales.json` - Sales records
- `returns.json` - Return records
- `customers.json` - Customer profiles
- `audit_log.json` - Activity logs
- `held_sales.json` - Held transactions

## Security Notes

⚠️ **Important**: This is a demonstration version. For production use:
- Implement password hashing (bcrypt)
- Add data encryption
- Enable automatic backups
- Set up user permissions properly
- Add receipt PDF generation library

## Customization

### Store Information
Edit the receipt template in `index.html` to customize:
- Store name
- Address
- Phone number
- Logo

### Tax Rate
Modify the tax calculation in `js/app.js`:
```javascript
const tax = subtotal * 0.1; // Change 0.1 to your tax rate
```

### Low Stock Threshold
Adjust the default threshold in `main.js`:
```javascript
ipcMain.handle('get-low-stock-products', async (event, threshold = 10) => {
```

## Troubleshooting

**Application won't start:**
- Ensure all dependencies are installed
- Check Node.js version
- Clear node_modules and reinstall

**Data not saving:**
- Check file permissions in data/ folder
- Ensure disk space is available

**Receipt printing issues:**
- Configure default printer in OS settings
- For thermal printers, install proper drivers

## Support

For issues and feature requests, please check the documentation or contact support.

## License

ISC License

---

Built with ❤️ using Electron
