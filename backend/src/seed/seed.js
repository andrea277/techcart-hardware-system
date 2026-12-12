require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Shipment = require('../models/Shipment');
const Cart = require('../models/Cart');
const Review = require('../models/Review');
const Job = require('../models/Job');

async function seedDatabase() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Vendor.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Shipment.deleteMany({}),
    Cart.deleteMany({}),
    Review.deleteMany({}),
    Job.deleteMany({})
  ]);

  const admin = await User.create({
    name: 'Admin Supervisor',
    email: 'admin@techcart.io',
    password: 'Password123!',
    role: 'admin'
  });

  const vendorUser1 = await User.create({
    name: 'Apex Silicon Manager',
    email: 'vendor@techcart.io',
    password: 'Password123!',
    role: 'vendor'
  });

  const vendorUser2 = await User.create({
    name: 'Delta Cooling Logistics',
    email: 'delta@techcart.io',
    password: 'Password123!',
    role: 'vendor'
  });

  const customer = await User.create({
    name: 'Omar Hassan',
    email: 'customer@techcart.io',
    password: 'Password123!',
    role: 'customer'
  });

  const vendor1 = await Vendor.create({
    owner: vendorUser1._id,
    companyName: 'Apex Silicon Logistics',
    warehouseCity: 'Cairo',
    contactEmail: vendorUser1.email
  });

  const vendor2 = await Vendor.create({
    owner: vendorUser2._id,
    companyName: 'Delta Hardware Hub',
    warehouseCity: 'Alexandria',
    contactEmail: vendorUser2.email
  });

  const categories = await Category.insertMany([
    { name: 'GPUs', slug: 'gpus', description: 'Graphics Cards for gaming and AI' },
    { name: 'CPUs', slug: 'cpus', description: 'Desktop Processors' },
    { name: 'RAM', slug: 'ram', description: 'DDR5 and DDR4 Memory Kits' },
    { name: 'Motherboards', slug: 'motherboards', description: 'Intel and AMD Motherboards' },
    { name: 'Storage', slug: 'storage', description: 'NVMe Gen4 and Gen5 SSDs' },
    { name: 'Peripherals', slug: 'peripherals', description: 'Monitors and Mechanical Keyboards' }
  ]);

  const catMap = {};
  for (let i = 0; i < categories.length; i++) {
    catMap[categories[i].slug] = categories[i]._id;
  }

  const products = await Product.insertMany([
    {
      name: 'NVIDIA GeForce RTX 5060 8GB',
      sku: 'GPU-NV-5060',
      brand: 'NVIDIA',
      description: 'Blackwell architecture GPU with DLSS 4 and PCIe 5.0 interface.',
      price: 19500,
      stock: 18,
      lowStockThreshold: 5,
      category: catMap.gpus,
      vendor: vendor1._id,
      imageUrl: 'https://images.unsplash.com/photo-1591488320449-011701bb6704?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'AMD Radeon RX 7800 XT 16GB',
      sku: 'GPU-AMD-7800XT',
      brand: 'AMD',
      description: 'High VRAM 1440p gaming graphics card with triple-fan cooling.',
      price: 24500,
      stock: 9,
      lowStockThreshold: 4,
      category: catMap.gpus,
      vendor: vendor2._id,
      imageUrl: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'Intel Core i5-14600K 14-Core',
      sku: 'CPU-INT-14600K',
      brand: 'Intel',
      description: 'Unlocked 14th Gen desktop processor up to 5.3 GHz turbo.',
      price: 13500,
      stock: 22,
      lowStockThreshold: 5,
      category: catMap.cpus,
      vendor: vendor1._id,
      imageUrl: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'AMD Ryzen 7 7800X3D',
      sku: 'CPU-AMD-7800X3D',
      brand: 'AMD',
      description: '8-Core gaming processor with 96MB 3D V-Cache.',
      price: 18900,
      stock: 4,
      lowStockThreshold: 5,
      category: catMap.cpus,
      vendor: vendor2._id,
      imageUrl: 'https://images.unsplash.com/photo-1555617981-dac3880eac6e?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'Corsair Vengeance 32GB DDR5-6000',
      sku: 'RAM-COR-32D5',
      brand: 'Corsair',
      description: 'Dual-channel 2x16GB CL30 DDR5 memory kit.',
      price: 5600,
      stock: 30,
      lowStockThreshold: 8,
      category: catMap.ram,
      vendor: vendor1._id,
      imageUrl: 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'MSI MAG B760M Mortar WiFi DDR5',
      sku: 'MB-MSI-B760M',
      brand: 'MSI',
      description: 'Micro-ATX LGA1700 motherboard with WiFi 6E and PCIe 5.0.',
      price: 8800,
      stock: 14,
      lowStockThreshold: 4,
      category: catMap.motherboards,
      vendor: vendor1._id,
      imageUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'Samsung 990 PRO 2TB NVMe SSD',
      sku: 'SSD-SAM-990P2T',
      brand: 'Samsung',
      description: 'PCIe 4.0 M.2 solid state drive up to 7450 MB/s read.',
      price: 8200,
      stock: 25,
      lowStockThreshold: 6,
      category: catMap.storage,
      vendor: vendor2._id,
      imageUrl: 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'Samsung Odyssey G5 27" 2K Curved',
      sku: 'MON-SAM-G527',
      brand: 'Samsung',
      description: '1440p 165Hz 1ms VA curved gaming monitor.',
      price: 12500,
      stock: 3,
      lowStockThreshold: 5,
      category: catMap.peripherals,
      vendor: vendor2._id,
      imageUrl: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80'
    },
    {
      name: 'AULA F75 Max Mechanical Keyboard',
      sku: 'KB-AULA-F75M',
      brand: 'AULA',
      description: '75% gasket-mounted mechanical keyboard with TFT screen and rotary knob.',
      price: 4300,
      stock: 16,
      lowStockThreshold: 4,
      category: catMap.peripherals,
      vendor: vendor1._id,
      imageUrl: 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=800&q=80'
    }
  ]);

  const sampleSubtotal = products[0].price + products[4].price;
  const sampleTotal = sampleSubtotal - Math.round(sampleSubtotal * 0.1);

  const sampleOrder = await Order.create({
    orderNumber: 'TC-100001-888',
    customer: customer._id,
    items: [
      {
        product: products[0]._id,
        vendor: vendor1._id,
        name: products[0].name,
        price: products[0].price,
        quantity: 1
      },
      {
        product: products[4]._id,
        vendor: vendor1._id,
        name: products[4].name,
        price: products[4].price,
        quantity: 1
      }
    ],
    totalAmount: sampleTotal,
    shippingAddress: {
      street: '14 El-Mirghany St, Heliopolis',
      city: 'Cairo',
      phone: '01000000000'
    },
    paymentStatus: 'paid',
    paymentIntentId: 'pi_seed_initial',
    status: 'shipped'
  });

  await Shipment.create({
    order: sampleOrder._id,
    vendor: vendor1._id,
    trackingCode: 'TRK-TC-100001-1',
    status: 'in_transit',
    events: [
      { status: 'queued', location: 'Cairo Hub', note: 'Order received' },
      { status: 'packed', location: 'Cairo Hub', note: 'Anti-static packaging completed' },
      { status: 'in_transit', location: 'Nasr City Sorting Center', note: 'Out for delivery' }
    ]
  });

  await Review.create({
    product: products[0]._id,
    user: customer._id,
    rating: 5,
    comment: 'Runs cool and quiet at 1440p with fast delivery.'
  });

  await Product.findByIdAndUpdate(products[0]._id, { ratingAverage: 5, ratingCount: 1 });

  await Job.create({
    type: 'LOW_STOCK_ALERT',
    payload: { sku: 'MON-SAM-G527', name: 'Samsung Odyssey G5 27" 2K Curved', stock: 3 },
    status: 'completed',
    attempts: 1,
    result: 'Seeded low stock warning',
    processedAt: new Date()
  });

  console.log('Seed completed:', { admin: admin.email, vendor: vendorUser1.email, customer: customer.email });
  await mongoose.disconnect();
}

seedDatabase().catch((err) => {
  console.error(err);
  process.exit(1);
});