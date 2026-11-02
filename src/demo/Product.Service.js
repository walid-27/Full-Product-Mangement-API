const { collections, clone, insert, findProduct, escapeRegex } = require("./store");
const AppError = require("../utils/AppError");

const LOW_STOCK_DEFAULT = 5;

const paginate = (rows, page, limit, extra = {}) => ({
  ...extra,
  products: rows.slice((page - 1) * limit, page * limit).map(clone),
  pagnition: {
    page,
    limit,
    total: rows.length,
    totalPages: Math.ceil(rows.length / limit),
  },
});

const parsePagination = (queryPage, queryLimit) => {
  const parsedPage = Number(queryPage ?? 1);
  const parsedLimit = Number(queryLimit ?? 12);

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    throw new AppError("Page must be a positive integer", 400);
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 50) {
    throw new AppError("Limit must be between 1 and 100", 400);
  }

  return { page: parsedPage, limit: parsedLimit };
};

const createProduct = async (data, file, userId) => {
  const { name, price, category, stock, lowStockThreshold, minStock } = data || {};

  if (!file) throw new AppError("check your form ", 400);

  const findExsitProduct = collections.products.find(
    (product) => product.name === name && String(product.owner) === String(userId)
  );

  if (findExsitProduct) throw new AppError("exsit product ", 400);

  if (!name || String(name).trim().length < 3) {
    throw new AppError("Product name must be at least 3 characters", 400);
  }

  if (price === undefined || Number(price) < 0) {
    throw new AppError("Price must be a positive number", 400);
  }

  const created = insert("products", {
    owner: String(userId),
    name,
    price: Number(price),
    category: category || "Uncategorized",
    stock: Number(stock ?? 0),
    minStock: Number(minStock ?? LOW_STOCK_DEFAULT),
    lowStockThreshold: Number(lowStockThreshold ?? LOW_STOCK_DEFAULT),
    image: file.filename,
  });

  return {
    message: "the product has been successfully created",
    Product: created,
  };
};

const getProduct = async (userId, querySearch, queryCategory, queryPage, queryLimit, querySort) => {
  const { page, limit } = parsePagination(queryPage, queryLimit);

  let rows = collections.products.filter((product) => String(product.owner) === String(userId));

  if (querySearch) {
    const regex = new RegExp(escapeRegex(querySearch), "i");
    rows = rows.filter((product) => regex.test(product.name) || regex.test(product.category || ""));
  }

  if (queryCategory) {
    const regex = new RegExp(escapeRegex(queryCategory), "i");
    rows = rows.filter((product) => regex.test(product.category || ""));
  }

  const allowedSortFields = ["name", "price", "createdAt", "stock"];
  const sortField = allowedSortFields.includes(querySort) ? querySort : "createdAt";

  rows = [...rows].sort((a, b) => {
    if (sortField === "name") return String(b.name).localeCompare(String(a.name));
    if (sortField === "createdAt") return new Date(b.createdAt) - new Date(a.createdAt);
    return Number(b[sortField] ?? 0) - Number(a[sortField] ?? 0);
  });

  return paginate(rows, page, limit);
};

const updateProduct = async (data, file, paramsid, userId) => {
  const product = findProduct(paramsid, userId);

  if (!product) throw new AppError("Any Product find it with this ID", 404);

  const { name, price, category, stock, lowStockThreshold, minStock } = data || {};

  if (file) product.image = file.filename;
  if (name !== undefined) product.name = name;
  if (price !== undefined) product.price = Number(price);
  if (category !== undefined) product.category = category;
  if (stock !== undefined) product.stock = Number(stock);
  if (lowStockThreshold !== undefined) product.lowStockThreshold = Number(lowStockThreshold);
  if (minStock !== undefined) product.minStock = Number(minStock);

  product.updatedAt = new Date().toISOString();

  return {
    message: "the prdouct was successfully updated",
    product: clone(product),
  };
};

const deleteProduct = async (productId, userId) => {
  const index = collections.products.findIndex(
    (product) => String(product._id) === String(productId) && String(product.owner) === String(userId)
  );

  if (index === -1) throw new AppError("The product is not found", 404);

  collections.products.splice(index, 1);

  return { message: "the product is deleted" };
};

const analysisProducts = async (userId) => {
  const rows = collections.products.filter((product) => String(product.owner) === String(userId));

  if (rows.length === 0) {
    return {
      totalProducts: 0,
      totalStock: 0,
      totalstockValue: 0,
      totalStockValue: 0,
      averagePrice: 0,
      totalPrice: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      byCategory: [],
    };
  }

  const threshold = (product) => Number(product.lowStockThreshold ?? LOW_STOCK_DEFAULT);

  const totals = rows.reduce(
    (accumulator, product) => {
      accumulator.totalStock += Number(product.stock);
      accumulator.totalstockValue += Number(product.price) * Number(product.stock);
      accumulator.totalPrice += Number(product.price);
      if (product.stock === 0) accumulator.outOfStockCount += 1;
      else if (product.stock <= threshold(product)) accumulator.lowStockCount += 1;
      return accumulator;
    },
    { totalStock: 0, totalstockValue: 0, totalPrice: 0, lowStockCount: 0, outOfStockCount: 0 }
  );

  const categories = new Map();

  for (const product of rows) {
    const key = product.category || "Uncategorized";
    const entry = categories.get(key) || { category: key, products: 0, stock: 0, value: 0 };
    entry.products += 1;
    entry.stock += Number(product.stock);
    entry.value += Number(product.price) * Number(product.stock);
    categories.set(key, entry);
  }

  return {
    totalProducts: rows.length,
    totalStock: totals.totalStock,
    totalstockValue: totals.totalstockValue,
    totalStockValue: totals.totalstockValue,
    averagePrice: totals.totalPrice / rows.length,
    totalPrice: totals.totalPrice,
    lowStockCount: totals.lowStockCount,
    outOfStockCount: totals.outOfStockCount,
    byCategory: [...categories.values()].sort((a, b) => b.value - a.value),
  };
};

module.exports = {
  createProduct,
  getProduct,
  updateProduct,
  deleteProduct,
  analysisProducts,
};
