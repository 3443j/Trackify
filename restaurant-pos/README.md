# 🍽️ Advanced Restaurant POS System

A comprehensive Point of Sale (POS) system built for modern restaurants with advanced features including real-time order management, kitchen display integration, table management, and analytics.

## Features

### Core Features
- **Point of Sale Interface** - Intuitive touch-friendly interface for order entry
- **Menu Management** - Categories, items, modifiers, and special instructions
- **Order Management** - Track orders from creation to completion
- **Table Management** - Visual table status tracking and assignment
- **User Authentication** - Role-based access control (Admin, Manager, Server, Kitchen)
- **Real-time Updates** - Socket.IO powered live updates across all devices

### Advanced Features
- **Modifier Groups** - Customizable options for menu items (sizes, add-ons, cooking preferences)
- **Multiple Order Types** - Dine-in, takeout, delivery, drive-thru
- **Payment Processing** - Support for multiple payment methods and split payments
- **Kitchen Display System** - Real-time order queue for kitchen staff
- **Analytics Dashboard** - Sales reports, popular items, revenue tracking
- **Inventory Tracking** - Monitor stock levels and automate reordering
- **Customer Management** - Track customer preferences and order history

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **Socket.IO** - Real-time communication
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### Frontend
- **React 18** - UI library
- **React Router** - Navigation
- **Zustand** - State management
- **Tailwind CSS** - Styling
- **Socket.IO Client** - Real-time updates
- **Axios** - HTTP client
- **React Hot Toast** - Notifications

## Project Structure

```
restaurant-pos/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── models/          # MongoDB schemas
│   │   ├── routes/          # API routes
│   │   ├── middleware/      # Auth & permissions
│   │   ├── data/            # Seed data
│   │   └── server.js        # Entry point
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── components/      # Reusable components
    │   ├── pages/           # Page components
    │   ├── context/         # State management
    │   ├── hooks/           # Custom hooks
    │   ├── utils/           # Utilities & API
    │   └── styles/          # CSS files
    └── package.json
```

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (v5 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
cd restaurant-pos
```

2. **Set up Backend**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your configuration
npm run seed    # Populate database with sample data
npm run dev     # Start development server
```

3. **Set up Frontend**
```bash
cd frontend
npm install
npm start       # Start development server on port 3000
```

### Default Login Credentials

After running the seed script:

| Role     | Username  | Password     | PIN  |
|----------|-----------|--------------|------|
| Admin    | admin     | admin123     | 0000 |
| Manager  | manager1  | manager123   | 1111 |
| Server   | server1   | server123    | 2222 |
| Kitchen  | kitchen1  | kitchen123   | 3333 |

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - Register new user (admin only)
- `GET /api/auth/me` - Get current user

### Menu
- `GET /api/menu/categories` - Get all categories
- `POST /api/menu/categories` - Create category
- `GET /api/menu/items` - Get menu items
- `POST /api/menu/items` - Create menu item
- `PUT /api/menu/items/:id` - Update menu item
- `PATCH /api/menu/items/:id/availability` - Toggle availability

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders` - Get orders (with filters)
- `GET /api/orders/:id` - Get single order
- `PUT /api/orders/:id/status` - Update order status
- `PUT /api/orders/:id/payment` - Process payment
- `PUT /api/orders/:id/cancel` - Cancel order
- `GET /api/orders/analytics/summary` - Get analytics

### Tables
- `GET /api/tables` - Get all tables
- `POST /api/tables` - Create table
- `PUT /api/tables/:id/status` - Update table status
- `GET /api/tables/summary` - Get occupancy summary

## Environment Variables

### Backend (.env)
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/restaurant-pos
JWT_SECRET=your-secret-key
STRIPE_SECRET_KEY=sk_test_xxx
NODE_ENV=development
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
```

## Key Features Explained

### 1. Modifier System
Menu items can have modifier groups with options:
- **Single Select**: Choose one option (e.g., cooking temperature)
- **Multiple Select**: Choose multiple options (e.g., toppings)
- **Required/Optional**: Enforce selection rules
- **Price Adjustments**: Options can have additional costs

### 2. Order Workflow
```
Pending → Confirmed → Preparing → Ready → Served → Completed
                                    ↓
                              Cancelled (any stage)
```

### 3. Real-time Updates
- New orders instantly appear in kitchen display
- Order status changes broadcast to all connected clients
- Table status updates reflected immediately
- Live sales dashboard

### 4. Role-Based Access
- **Admin**: Full system access, user management
- **Manager**: Menu management, reports, overrides
- **Server**: POS operations, order management
- **Kitchen**: View orders, update preparation status

## Future Enhancements

- [ ] QR code ordering for tables
- [ ] Customer loyalty program
- [ ] Advanced inventory forecasting
- [ ] Multi-location support
- [ ] Integration with delivery platforms
- [ ] Employee scheduling
- [ ] Recipe cost calculator
- [ ] Mobile app for managers

## License

MIT License - feel free to use this project for learning or commercial purposes.

## Support

For issues or questions, please create an issue in the repository.

---

Built with ❤️ for the restaurant industry
