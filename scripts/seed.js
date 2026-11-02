/**
 * Seeds a REAL MongoDB database with the same demo shop used by demo mode.
 *
 *   npm run seed
 *
 * Requires MONGO_URL in .env. Existing data for the demo account is replaced.
 */
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const Auth = require("../src/models/Auth");
const Product = require("../src/models/Product");
const Order = require("../src/models/Order");
const StockMovement = require("../src/models/inventroy");
const { demoUser, demoProducts, demoOrders } = require("../src/demo/catalogue");

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days) => new Date(Date.now() - days * DAY);

const run = async () => {
  if (!process.env.MONGO_URL) {
    console.error("MONGO_URL is missing. Add it to .env before running the seed script.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URL);
  console.log("Connected to MongoDB");

  let user = await Auth.findOne({ email: demoUser.email });

  if (!user) {
    user = await Auth.create({
      name: demoUser.name,
      email: demoUser.email,
      password: await bcrypt.hash(demoUser.password, 10),
    });
    console.log(`Created account ${demoUser.email} / ${demoUser.password}`);
  } else {
    console.log(`Re-using account ${demoUser.email}`);
  }

  await Product.deleteMany({ owner: user._id });
  await Order.deleteMany({ owner: user._id });
  await StockMovement.deleteMany({ owner: user._id });

  const activeOrders = demoOrders.filter((order) => order.status !== "cancelled");

  const soldUnits = {};
  for (const order of activeOrders) {
    for (const item of order.items) {
      soldUnits[item.key] = (soldUnits[item.key] || 0) + item.quantity;
    }
  }

  const products = {};
  const balances = {};

  for (const [index, product] of demoProducts.entries()) {
    const created = await Product.create({
      owner: user._id,
      name: product.name,
      price: product.price,
      category: product.category,
      stock: product.stock,
      minStock: 5,
      lowStockThreshold: product.lowStockThreshold,
      image: product.image,
      createdAt: daysAgo(34 - index * 3),
      updatedAt: daysAgo(20),
    });

    products[product.key] = created;

    const sold = soldUnits[product.key] || 0;
    const restock = Math.min(8, product.stock + sold);
    const opening = product.stock + sold - restock;

    if (opening > 0) {
      await StockMovement.create({
        owner: user._id,
        product: created._id,
        action: "in",
        quantity: opening,
        stockBefore: 0,
        stockAfter: opening,
        createdAt: daysAgo(33 - index * 3),
      });
    }

    if (restock > 0) {
      await StockMovement.create({
        owner: user._id,
        product: created._id,
        action: "in",
        quantity: restock,
        stockBefore: opening,
        stockAfter: opening + restock,
        createdAt: daysAgo(20),
      });
    }

    balances[product.key] = opening + restock;
  }

  const chronological = [...activeOrders].sort((a, b) => b.daysAgo - a.daysAgo);

  for (const order of chronological) {
    const lines = order.items.map((item) => ({
      product: products[item.key]._id,
      quantity: item.quantity,
      price: products[item.key].price,
    }));

    await Order.create({
      owner: user._id,
      products: lines,
      userInfo: order.userInfo,
      totalPrice: lines.reduce((total, line) => total + line.price * line.quantity, 0),
      status: order.status,
      createdAt: daysAgo(order.daysAgo),
      updatedAt: daysAgo(order.daysAgo),
    });

    for (const [position, item] of order.items.entries()) {
      const stockBefore = balances[item.key];
      const stockAfter = stockBefore - item.quantity;

      await StockMovement.create({
        owner: user._id,
        product: lines[position].product,
        action: "out",
        quantity: item.quantity,
        stockBefore,
        stockAfter,
        createdAt: daysAgo(order.daysAgo),
      });

      balances[item.key] = stockAfter;
    }
  }

  const cancelled = demoOrders.find((order) => order.status === "cancelled");
  if (cancelled) {
    const lines = cancelled.items.map((item) => ({
      product: products[item.key]._id,
      quantity: item.quantity,
      price: products[item.key].price,
    }));

    await Order.create({
      owner: user._id,
      products: lines,
      userInfo: cancelled.userInfo,
      totalPrice: lines.reduce((total, line) => total + line.price * line.quantity, 0),
      status: "cancelled",
      createdAt: daysAgo(cancelled.daysAgo),
      updatedAt: daysAgo(cancelled.daysAgo),
    });
  }

  console.log(
    `Seeded ${Object.keys(products).length} products and ${demoOrders.length} orders for ${demoUser.email}`
  );

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error("Seed failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
