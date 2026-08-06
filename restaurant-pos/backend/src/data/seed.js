const mongoose = require('mongoose');
const MenuCategory = require('../models/MenuCategory');
const MenuItem = require('../models/MenuItem');
const User = require('../models/User');
const Table = require('../models/Table');

const seedDatabase = async () => {
  try {
    console.log('🌱 Starting database seeding...');

    // Connect to MongoDB
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/restaurant-pos';
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await MenuCategory.deleteMany({});
    await MenuItem.deleteMany({});
    await User.deleteMany({});
    await Table.deleteMany({});

    // Create admin user
    console.log('👤 Creating admin user...');
    const adminUser = new User({
      username: 'admin',
      email: 'admin@restaurant.com',
      password: 'admin123',
      role: 'admin',
      firstName: 'System',
      lastName: 'Administrator',
      pin: '0000'
    });
    await adminUser.save();
    console.log('✅ Admin user created (username: admin, password: admin123)');

    // Create sample users
    const users = [
      {
        username: 'manager1',
        email: 'manager@restaurant.com',
        password: 'manager123',
        role: 'manager',
        firstName: 'John',
        lastName: 'Manager',
        pin: '1111'
      },
      {
        username: 'server1',
        email: 'server1@restaurant.com',
        password: 'server123',
        role: 'server',
        firstName: 'Sarah',
        lastName: 'Johnson',
        pin: '2222'
      },
      {
        username: 'kitchen1',
        email: 'kitchen@restaurant.com',
        password: 'kitchen123',
        role: 'kitchen',
        firstName: 'Mike',
        lastName: 'Chef',
        pin: '3333'
      }
    ];

    for (const userData of users) {
      const user = new User(userData);
      await user.save();
    }
    console.log('✅ Sample users created');

    // Create menu categories
    console.log('📋 Creating menu categories...');
    const categories = [
      { name: 'Appetizers', description: 'Start your meal right', displayOrder: 1 },
      { name: 'Main Courses', description: 'Hearty entrees', displayOrder: 2 },
      { name: 'Salads', description: 'Fresh and healthy', displayOrder: 3 },
      { name: 'Burgers', description: 'Classic and gourmet burgers', displayOrder: 4 },
      { name: 'Pizza', description: 'Wood-fired pizzas', displayOrder: 5 },
      { name: 'Desserts', description: 'Sweet endings', displayOrder: 6 },
      { name: 'Beverages', description: 'Drinks & refreshments', displayOrder: 7 }
    ];

    const createdCategories = [];
    for (const catData of categories) {
      const category = new MenuCategory(catData);
      await category.save();
      createdCategories.push(category);
    }
    console.log('✅ Menu categories created');

    // Create menu items
    console.log('🍔 Creating menu items...');
    const menuItems = [
      {
        name: 'Buffalo Wings',
        description: 'Crispy chicken wings with spicy buffalo sauce',
        price: 12.99,
        cost: 5.50,
        category: createdCategories[0]._id,
        preparationTime: 15,
        calories: 850,
        allergens: ['dairy'],
        tags: ['spicy', 'popular']
      },
      {
        name: 'Mozzarella Sticks',
        description: 'Golden fried mozzarella with marinara sauce',
        price: 9.99,
        cost: 3.50,
        category: createdCategories[0]._id,
        preparationTime: 10,
        calories: 720,
        allergens: ['dairy', 'gluten'],
        tags: ['vegetarian']
      },
      {
        name: 'Grilled Salmon',
        description: 'Atlantic salmon with lemon butter sauce, served with vegetables',
        price: 24.99,
        cost: 10.00,
        category: createdCategories[1]._id,
        preparationTime: 20,
        calories: 550,
        allergens: ['fish', 'dairy'],
        tags: ['healthy', 'gluten-free']
      },
      {
        name: 'Ribeye Steak',
        description: '12oz prime ribeye with garlic mashed potatoes',
        price: 32.99,
        cost: 14.00,
        category: createdCategories[1]._id,
        preparationTime: 25,
        calories: 890,
        allergens: ['dairy'],
        tags: ['premium', 'gluten-free']
      },
      {
        name: 'Chicken Parmesan',
        description: 'Breaded chicken breast with marinara and melted mozzarella',
        price: 19.99,
        cost: 7.50,
        category: createdCategories[1]._id,
        preparationTime: 20,
        calories: 780,
        allergens: ['dairy', 'gluten'],
        modifierGroups: [{
          name: 'Pasta Side',
          type: 'single',
          required: false,
          options: [
            { name: 'Spaghetti', price: 0 },
            { name: 'Penne', price: 0 },
            { name: 'Fettuccine', price: 1.00 }
          ]
        }]
      },
      {
        name: 'Caesar Salad',
        description: 'Romaine lettuce, parmesan, croutons, Caesar dressing',
        price: 11.99,
        cost: 3.00,
        category: createdCategories[2]._id,
        preparationTime: 8,
        calories: 350,
        allergens: ['dairy', 'gluten', 'eggs'],
        modifierGroups: [{
          name: 'Add Protein',
          type: 'single',
          required: false,
          options: [
            { name: 'Grilled Chicken', price: 5.00 },
            { name: 'Grilled Shrimp', price: 7.00 },
            { name: 'Salmon', price: 8.00 }
          ]
        }]
      },
      {
        name: 'Classic Burger',
        description: '1/3 lb beef patty with lettuce, tomato, onion, pickles',
        price: 14.99,
        cost: 5.00,
        category: createdCategories[3]._id,
        preparationTime: 15,
        calories: 680,
        allergens: ['gluten', 'dairy'],
        modifierGroups: [
          {
            name: 'Cheese',
            type: 'single',
            required: false,
            options: [
              { name: 'American', price: 0 },
              { name: 'Cheddar', price: 0 },
              { name: 'Swiss', price: 0 },
              { name: 'Pepper Jack', price: 0.50 }
            ]
          },
          {
            name: 'Cook Temperature',
            type: 'single',
            required: true,
            options: [
              { name: 'Rare', price: 0 },
              { name: 'Medium Rare', price: 0 },
              { name: 'Medium', price: 0 },
              { name: 'Medium Well', price: 0 },
              { name: 'Well Done', price: 0 }
            ]
          }
        ]
      },
      {
        name: 'Margherita Pizza',
        description: 'Fresh mozzarella, tomatoes, basil, olive oil',
        price: 16.99,
        cost: 5.50,
        category: createdCategories[4]._id,
        preparationTime: 18,
        calories: 800,
        allergens: ['dairy', 'gluten'],
        tags: ['vegetarian'],
        modifierGroups: [{
          name: 'Size',
          type: 'single',
          required: true,
          options: [
            { name: '12 inch', price: 0 },
            { name: '16 inch', price: 6.00 }
          ]
        }]
      },
      {
        name: 'Chocolate Lava Cake',
        description: 'Warm chocolate cake with molten center, vanilla ice cream',
        price: 8.99,
        cost: 2.50,
        category: createdCategories[5]._id,
        preparationTime: 12,
        calories: 520,
        allergens: ['dairy', 'eggs', 'gluten'],
        tags: ['popular']
      },
      {
        name: 'Soft Drinks',
        description: 'Coca-Cola, Sprite, Fanta, Root Beer',
        price: 2.99,
        cost: 0.50,
        category: createdCategories[6]._id,
        preparationTime: 1,
        calories: 150,
        modifierGroups: [{
          name: 'Select Drink',
          type: 'single',
          required: true,
          options: [
            { name: 'Coca-Cola', price: 0 },
            { name: 'Sprite', price: 0 },
            { name: 'Fanta Orange', price: 0 },
            { name: 'Root Beer', price: 0 },
            { name: 'Iced Tea', price: 0 }
          ]
        }]
      }
    ];

    for (const itemData of menuItems) {
      const item = new MenuItem(itemData);
      await item.save();
    }
    console.log('✅ Menu items created');

    // Create tables
    console.log('🪑 Creating tables...');
    const tables = [
      { tableNumber: 1, capacity: 2, section: 'main' },
      { tableNumber: 2, capacity: 2, section: 'main' },
      { tableNumber: 3, capacity: 4, section: 'main' },
      { tableNumber: 4, capacity: 4, section: 'main' },
      { tableNumber: 5, capacity: 6, section: 'main' },
      { tableNumber: 6, capacity: 2, section: 'patio' },
      { tableNumber: 7, capacity: 4, section: 'patio' },
      { tableNumber: 8, capacity: 4, section: 'patio' },
      { tableNumber: 9, capacity: 8, section: 'vip' },
      { tableNumber: 10, capacity: 2, section: 'bar' }
    ];

    for (const tableData of tables) {
      const table = new Table(tableData);
      await table.save();
    }
    console.log('✅ Tables created');

    console.log('\n🎉 Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`   - Users: ${await User.countDocuments()}`);
    console.log(`   - Categories: ${await MenuCategory.countDocuments()}`);
    console.log(`   - Menu Items: ${await MenuItem.countDocuments()}`);
    console.log(`   - Tables: ${await Table.countDocuments()}`);
    console.log('\n🔐 Login credentials:');
    console.log('   Admin: username=admin, password=admin123');
    console.log('   Manager: username=manager1, password=manager123');
    console.log('   Server: username=server1, password=server123');
    console.log('   Kitchen: username=kitchen1, password=kitchen123');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
