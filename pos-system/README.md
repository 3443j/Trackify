# POS System - Point of Sale for Shop, Store & Supermarket

A modern, responsive Point of Sale (POS) system built with React, designed for shops, stores, and supermarkets.

## Features

### 🛒 Point of Sale (POS)
- **Product Grid**: Browse products with search and category filtering
- **Shopping Cart**: Add/remove items, adjust quantities in real-time
- **Barcode Support**: Search products by barcode or name
- **Stock Management**: Real-time stock tracking with low-stock indicators
- **Checkout**: Multiple payment methods (Cash, Card, Mobile Payment)
- **Transaction Complete**: Instant confirmation with transaction ID

### 📦 Inventory Management
- **Add Products**: Create new products with name, price, category, stock, and barcode
- **Edit Products**: Update existing product information
- **Delete Products**: Remove products from inventory
- **Stock Status**: Visual indicators for In Stock, Low Stock, and Out of Stock
- **Search & Filter**: Find products quickly by name, barcode, or category
- **Categories**: Organize products by category (Dairy, Bakery, Fruits, etc.)

### 📊 Reports & Analytics
- **Dashboard Stats**: 
  - Today's Revenue
  - Today's Transactions
  - Total Revenue
  - Low Stock Alerts
- **Sales by Category**: Visual bar chart showing revenue per category
- **Transaction History**: Recent transactions with details
- **Low Stock Alerts**: Automatic alerts for products running low on stock

## Tech Stack

- **Frontend**: React 18
- **Build Tool**: Vite
- **State Management**: Zustand
- **Routing**: React Router DOM
- **Icons**: Lucide React
- **Styling**: CSS-in-JS (inline styles)

## Project Structure

```
pos-system/
├── src/
│   ├── components/
│   │   └── Layout.jsx          # Main layout with sidebar navigation
│   ├── pages/
│   │   ├── POS.jsx             # Point of Sale page
│   │   ├── Inventory.jsx       # Inventory management page
│   │   └── Reports.jsx         # Reports and analytics page
│   ├── store/
│   │   └── useStore.js         # Global state management
│   ├── styles/
│   │   └── index.css           # Global styles
│   ├── App.jsx                 # Main app component with routing
│   └── main.jsx                # Entry point
├── public/
├── index.html
├── package.json
└── vite.config.js
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher recommended)
- npm or yarn

### Installation

1. Navigate to the project directory:
```bash
cd pos-system
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and visit `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The production build will be in the `dist/` folder.

### Preview Production Build

```bash
npm run preview
```

## Usage Guide

### Using the POS System

1. **Browse Products**: 
   - Click on product cards to add them to cart
   - Use the search bar to find products by name or barcode
   - Filter by category using the category buttons

2. **Manage Cart**:
   - Adjust quantities using + and - buttons
   - Remove items with the trash icon
   - Clear entire cart with "Clear All" button

3. **Checkout**:
   - Click "Proceed to Checkout"
   - Select payment method
   - Review order summary
   - Complete the sale

### Managing Inventory

1. **Add Product**:
   - Click "Add Product" button
   - Fill in product details
   - Barcode is auto-generated if left empty

2. **Edit Product**:
   - Click the edit (pencil) icon on any product
   - Update information
   - Save changes

3. **Delete Product**:
   - Click the delete (trash) icon
   - Confirm deletion

### Viewing Reports

- Check daily and total revenue
- Monitor sales performance by category
- Review recent transactions
- Get alerts for low stock items

## Sample Data

The system comes pre-loaded with sample products across various categories:
- Dairy (Milk, Eggs, Cheese)
- Bakery (Bread)
- Fruits (Apple, Banana)
- Meat (Chicken Breast)
- Grains (Rice, Pasta)
- Beverages (Orange Juice)

## Customization

### Adding Tax
Modify the cart calculation in `src/pages/POS.jsx` to include tax:
```javascript
const taxRate = 0.08; // 8%
const tax = getCartTotal() * taxRate;
const totalWithTax = getCartTotal() + tax;
```

### Adding New Categories
Update the categories array in `src/pages/Inventory.jsx`:
```javascript
const categories = ['Dairy', 'Bakery', 'Fruits', 'Your Category'];
```

### Styling
Global styles are in `src/styles/index.css`. Component-specific styles are defined as JavaScript objects in each component file.

## License

This project is open source and available under the MIT License.

## Support

For issues or feature requests, please create an issue in the repository.
