# POS System - Point of Sale for Shops, Stores & Supermarkets

A comprehensive offline-capable Point of Sale (POS) system built with Python Flask for desktop use.

## Features

### Core POS Functionality
- **Offline Operation**: Works without internet connection using SQLite database
- **Product Search**: Search by name, barcode, or SKU
- **Barcode Scanning**: Support for USB barcode scanners
- **Shopping Cart**: Add/remove items, adjust quantities
- **Multiple Payment Methods**: Cash, Card, Mobile Payment
- **Discount & Tax Support**: Configurable discounts and tax rates
- **Hold & Resume Sales**: Put sales on hold and resume later
- **Customer Selection**: Assign sales to customers or walk-in

### Inventory Management
- **Product Management**: Add, edit, delete products
- **Stock Tracking**: Real-time inventory updates
- **Low Stock Alerts**: Automatic notifications for low stock items
- **Categories**: Organize products by category
- **Barcode/SKU Support**: Unique product identification

### Sales Management
- **Sales History**: View all completed transactions
- **Receipt Printing**: Print receipts or export to PDF
- **Reprint Receipts**: Reprint any previous receipt
- **Returns Processing**: Handle customer returns with stock restoration

### Customer Management
- **Customer Profiles**: Store customer information
- **Loyalty Points**: Automatic points accumulation on purchases
- **Purchase History**: Track customer buying patterns

### User Management & Security
- **User Authentication**: Secure login/signup system
- **Role-Based Access**: Admin, Manager, Cashier roles
- **Audit Logging**: Track all system activities
- **Password Hashing**: Secure password storage
- **Session Management**: Cash session tracking

### Reports & Analytics
- **Sales Reports**: Filter by date range
- **Product Performance**: Best-selling products
- **Export Data**: Export reports to CSV
- **Audit Log Export**: Export audit trails

### Admin Dashboard
- **Sales Overview**: Today's sales and transactions
- **Low Stock Alerts**: Visual warnings for inventory
- **Recent Activity**: Quick view of recent sales

## Installation

### Prerequisites
- Python 3.8 or higher
- pip package manager

### Setup

1. Navigate to the pos_system directory:
```bash
cd /workspace/pos_system
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the application:
```bash
python app.py
```

4. Open your browser and navigate to:
```
http://localhost:5000
```

### Default Login Credentials
- **Username**: admin
- **Password**: admin123

**Important**: Change the default password after first login!

## Usage Guide

### Making a Sale
1. Navigate to "POS Terminal" from the menu
2. Search for products or scan barcodes
3. Click on products to add to cart
4. Select customer (optional)
5. Apply discount/tax if needed
6. Click "Checkout"
7. Select payment method and enter amount received
8. Complete sale and print receipt

### Managing Inventory
1. Go to "Inventory" (Admin/Manager only)
2. Click "+ Add Product" to create new products
3. Fill in product details including barcode, price, stock
4. Edit existing products as needed
5. Monitor low stock alerts on dashboard

### Processing Returns
1. Find the original sale in "Sales"
2. View sale details
3. Process return with reason
4. System automatically restores stock

### Generating Reports
1. Go to "Reports" (Admin/Manager only)
2. Select date range
3. View sales analytics
4. Export to CSV for further analysis

## Keyboard Shortcuts
- **F1**: Focus product search
- **F2**: Proceed to checkout
- **Enter**: Add scanned product to cart
- **Escape**: Close modal/clear cart

## File Structure
```
pos_system/
├── app.py                 # Main application
├── requirements.txt       # Python dependencies
├── pos_system.db         # SQLite database (created on first run)
├── templates/            # HTML templates
│   ├── login.html
│   ├── signup.html
│   ├── dashboard.html
│   ├── pos.html
│   ├── sales.html
│   ├── inventory.html
│   ├── customers.html
│   ├── reports.html
│   ├── users.html
│   ├── receipt.html
│   └── navbar.html
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── pos.js
└── reports/              # Generated reports directory
```

## Security Features
- Password hashing using Werkzeug
- Role-based access control
- Audit logging for all critical actions
- Session management
- Input validation
- SQL injection protection via SQLAlchemy ORM

## Customization

### Changing Store Information
Edit the store details in:
- `app.py` - generate_receipt_pdf function
- `templates/receipt.html`

### Database Configuration
Modify database settings in `app.py`:
```python
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///pos_system.db'
```

### Secret Key
Change the secret key in production:
```python
app.config['SECRET_KEY'] = 'your-secure-secret-key'
```

## Support & Maintenance

### Backup Database
Regularly backup `pos_system.db` file to prevent data loss.

### Clear Cache
If experiencing issues, clear browser cache and restart the application.

### Logs
Check `server.log` for application errors and debugging information.

## License
This POS system is provided as-is for educational and commercial use.

---

**Note**: This is an offline-first system designed for single-location use. For multi-location or cloud-synced operations, additional infrastructure would be required.
