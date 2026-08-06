# POS System - Offline Desktop Point of Sale

A complete offline desktop Point of Sale (POS) system built with Electron and SQLite. Perfect for shops, stores, and supermarkets.

## Features

- **Point of Sale**: Fast checkout with product search and cart management
- **Product Management**: Add, edit, delete products with barcode support
- **Inventory Tracking**: Automatic stock management
- **Transaction History**: View all past sales
- **Sales Reports**: Daily sales statistics
- **Offline First**: Works without internet connection
- **Local Database**: SQLite database for data persistence

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm

### Setup

1. Install dependencies:
```bash
npm install
```

2. Run the application:
```bash
npm start
```

## Usage

### Adding Products
1. Navigate to the "Products" tab
2. Click "+ Add Product"
3. Fill in product details (name, barcode, price, stock, category)
4. Click Save

### Making a Sale
1. On the "Point of Sale" screen, search or browse products
2. Click on products to add them to cart
3. Adjust quantities using +/- buttons
4. Click "Checkout"
5. Enter customer name (optional) and select payment method
6. Click "Complete Sale"

### Viewing Reports
1. Navigate to the "Reports" tab
2. View today's sales total and transaction count

## Building for Distribution

To create executable files for your platform:

```bash
npm install --save-dev electron-builder
npm run build
```

This will create distributable packages in the `dist` folder:
- Windows: `.exe` installer
- macOS: `.dmg` file
- Linux: `.AppImage` file

## Project Structure

```
pos-system/
├── main.js          # Electron main process
├── preload.js       # Preload script for IPC
├── database.js      # SQLite database operations
├── index.html       # Main UI
├── renderer.js      # Frontend JavaScript
├── package.json     # Project configuration
└── README.md        # This file
```

## Database

The application uses SQLite with the following tables:
- **products**: Product catalog with inventory
- **transactions**: Sales records
- **transaction_items**: Items in each transaction
- **settings**: Application settings

Data is stored locally in the user's application data directory.

## License

ISC
