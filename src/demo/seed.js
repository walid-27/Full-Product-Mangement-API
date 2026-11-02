const bcrypt = require("bcrypt");
const { collections, insert } = require("./store");
const { demoUser, demoProducts, demoOrders } = require("./catalogue");

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days) => new Date(Date.now() - days * DAY).toISOString();

/**
 * Fills the in-memory store with a believable shop: one account,
 * six products, a coherent stock movement history and orders in
 * different states. Stocks always reconcile (initial + in - out = current).
 */
const seed = async () => {
  if (collections.users.length > 0) return null;

  const password = await bcrypt.hash(demoUser.password, 10);

  const user = insert("users", {
    name: demoUser.name,
    email: demoUser.email,
    password,
    createdAt: daysAgo(45),
  });

  const activeOrders = demoOrders.filter((order) => order.status !== "cancelled");

  // Units already sold (cancelled orders do not move stock).
  const soldUnits = {};
  for (const order of activeOrders) {
    for (const item of order.items) {
      soldUnits[item.key] = (soldUnits[item.key] || 0) + item.quantity;
    }
  }

  const products = {};
  const balances = {};

  demoProducts.forEach((product, index) => {
    const created = insert("products", {
      owner: user._id,
      name: product.name,
      price: product.price,
      category: product.category,
      stock: product.stock,
      minStock: 5,
      lowStockThreshold: product.lowStockThreshold,
      image: product.image,
      createdAt: daysAgo(34 - index * 3),
    });

    products[product.key] = created;

    const sold = soldUnits[product.key] || 0;
    const restock = Math.min(8, product.stock + sold);
    const opening = product.stock + sold - restock;

    if (opening > 0) {
      insert("movements", {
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
      insert("movements", {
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
  });

  // Oldest orders first so the running stock balances stay realistic.
  const chronological = [...activeOrders].sort((a, b) => b.daysAgo - a.daysAgo);

  for (const order of chronological) {
    const lines = order.items.map((item) => ({
      product: products[item.key]._id,
      quantity: item.quantity,
      price: products[item.key].price,
    }));

    insert("orders", {
      owner: user._id,
      products: lines,
      userInfo: order.userInfo,
      totalPrice: lines.reduce((total, line) => total + line.price * line.quantity, 0),
      status: order.status,
      createdAt: daysAgo(order.daysAgo),
    });

    order.items.forEach((item, position) => {
      const stockBefore = balances[item.key];
      const stockAfter = stockBefore - item.quantity;

      insert("movements", {
        owner: user._id,
        product: lines[position].product,
        action: "out",
        quantity: item.quantity,
        stockBefore,
        stockAfter,
        createdAt: daysAgo(order.daysAgo),
      });

      balances[item.key] = stockAfter;
    });
  }

  // Cancelled order: kept in the history, no stock movement.
  const cancelled = demoOrders.find((order) => order.status === "cancelled");
  if (cancelled) {
    const lines = cancelled.items.map((item) => ({
      product: products[item.key]._id,
      quantity: item.quantity,
      price: products[item.key].price,
    }));

    insert("orders", {
      owner: user._id,
      products: lines,
      userInfo: cancelled.userInfo,
      totalPrice: lines.reduce((total, line) => total + line.price * line.quantity, 0),
      status: "cancelled",
      createdAt: daysAgo(cancelled.daysAgo),
    });
  }

  return {
    email: demoUser.email,
    password: demoUser.password,
    products: Object.keys(products).length,
    orders: collections.orders.length,
  };
};

module.exports = { seed };
