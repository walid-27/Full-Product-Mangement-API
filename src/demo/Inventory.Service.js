const { collections, clone, insert, findProduct, isId } = require("./store");
const AppError = require("../utils/AppError");

const recordMovement = ({ owner, product, action, quantity, stockBefore, stockAfter }) =>
  insert("movements", {
    owner: String(owner),
    product: String(product),
    action,
    quantity,
    stockBefore,
    stockAfter,
  });

const StockIn = async (data, productId, userId) => {
  const { quantity } = data ?? {};

  if (quantity <= 0 || !Number.isInteger(quantity)) {
    throw new AppError("Quantity must be a positive integer", 400);
  }

  if (!isId(productId)) throw new AppError("this product no found it", 404);

  const product = findProduct(productId, userId);

  if (!product) throw new AppError("this product no found it", 404);

  const stockBefore = product.stock;
  const stockAfter = product.stock + quantity;

  product.stock = stockAfter;
  product.updatedAt = new Date().toISOString();

  return recordMovement({
    owner: userId,
    product: productId,
    action: "in",
    quantity,
    stockBefore,
    stockAfter,
  });
};

const StockOutWithSession = async (data, productId, userId) => {
  const { quantity } = data;

  if (!isId(productId)) throw new AppError("Product not found", 404);

  const product = findProduct(productId, userId);

  if (!product) throw new AppError("Product not found", 404);

  if (product.stock < quantity) throw new AppError("Insufficient stock", 409);

  const stockBefore = product.stock;
  const stockAfter = stockBefore - quantity;

  product.stock = stockAfter;
  product.updatedAt = new Date().toISOString();

  return recordMovement({
    owner: userId,
    product: productId,
    action: "out",
    quantity,
    stockBefore,
    stockAfter,
  });
};

const StockOut = async (data, productId, userId) => {
  const { quantity } = data ?? {};

  if (typeof quantity !== "number" || quantity <= 0 || !Number.isInteger(quantity)) {
    throw new AppError("Quantity must be a positive integer", 400);
  }

  return StockOutWithSession({ quantity }, productId, userId);
};

const stockAlert = async (userId) => {
  const rows = collections.products.filter(
    (product) =>
      String(product.owner) === String(userId) &&
      product.stock > 0 &&
      product.stock <= Number(product.lowStockThreshold ?? 5)
  );

  return rows.map(clone);
};

const OutStock = async (userId) => {
  const rows = collections.products.filter(
    (product) => String(product.owner) === String(userId) && product.stock === 0
  );

  return rows.map(clone);
};

const getMovements = async (userId, queryAction, queryProduct, queryPage, queryLimit) => {
  const parsedPage = Number(queryPage ?? 1);
  const parsedLimit = Number(queryLimit ?? 12);

  if (!Number.isInteger(parsedPage) || parsedPage < 1) throw new AppError("Page must be a positive integer", 400);
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
    throw new AppError("Limit must be between 1 and 100", 400);
  }

  let rows = collections.movements.filter((movement) => String(movement.owner) === String(userId));

  if (queryAction) rows = rows.filter((movement) => movement.action === queryAction);
  if (queryProduct) rows = rows.filter((movement) => String(movement.product) === String(queryProduct));

  rows = [...rows].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = rows.length;
  const start = (parsedPage - 1) * parsedLimit;

  const movements = rows.slice(start, start + parsedLimit).map((movement) => {
    const product = collections.products.find((item) => String(item._id) === String(movement.product));

    return clone({
      ...movement,
      product: product
        ? { _id: product._id, name: product.name, image: product.image, category: product.category, price: product.price }
        : movement.product,
    });
  });

  return {
    movements,
    pagnition: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

module.exports = { StockIn, StockOut, stockAlert, OutStock, getMovements };
