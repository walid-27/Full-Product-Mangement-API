const { collections, clone, insert, findProduct, isId, escapeRegex } = require("./store");
const AppError = require("../utils/AppError");
const Inventory = require("./Inventory.Service");

const STATUSES = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const PHONE_REGEX = /^(0[567]\d{8}|\+213[567]\d{7})$/;

const populate = (order) =>
  clone({
    ...order,
    products: order.products.map((line) => {
      const product = collections.products.find((item) => String(item._id) === String(line.product));

      return {
        ...line,
        product: product
          ? {
              _id: product._id,
              name: product.name,
              image: product.image,
              category: product.category,
              price: product.price,
              stock: product.stock,
            }
          : line.product,
      };
    }),
  });

const validateUserInfo = (userInfo) => {
  if (!userInfo) throw new AppError("Please Complete your Form ", 400);

  for (const field of ["name", "number", "city", "address", "delivery"]) {
    if (!userInfo[field]) throw new AppError(`userInfo.${field} is required`, 400);
  }

  if (!PHONE_REGEX.test(String(userInfo.number))) {
    throw new AppError("Invalid Algerian phone number", 400);
  }

  if (!["Domicile", "Desk"].includes(userInfo.delivery)) {
    throw new AppError("Delivery must be Domicile or Desk", 400);
  }
};

const createOrder = async (data, userId) => {
  const { products, userInfo } = data || {};

  if (!Array.isArray(products) || products.length === 0) throw new AppError("Any Product selected", 400);

  validateUserInfo(userInfo);

  const productsID = products.map((product) => product.product);
  const uniqueProductIds = new Set(productsID.map((id) => String(id)));

  if (uniqueProductIds.size !== productsID.length) {
    throw new AppError("Duplicate products are not allowed", 400);
  }

  const orderedLines = [];

  for (const requestQuntity of products) {
    if (!Number.isInteger(requestQuntity.quantity) || requestQuntity.quantity <= 0) {
      throw new AppError("Quantity must be a positive integer", 400);
    }

    const product = findProduct(requestQuntity.product, userId);

    if (!product) throw new AppError("Product not found", 404);

    if (requestQuntity.quantity > product.stock) {
      throw new AppError(`Insufficient stock for ${product.name}`, 400);
    }

    orderedLines.push({
      product: String(product._id),
      quantity: requestQuntity.quantity,
      price: product.price,
    });
  }

  const totalPrice = orderedLines.reduce((total, line) => total + line.price * line.quantity, 0);

  // Move the stock first: if any line fails, nothing is written (in-memory "transaction").
  for (const line of orderedLines) {
    await Inventory.StockOut({ quantity: line.quantity }, line.product, userId);
  }

  const order = insert("orders", {
    owner: String(userId),
    products: orderedLines,
    userInfo: {
      name: userInfo.name,
      number: userInfo.number,
      city: userInfo.city,
      address: userInfo.address,
      delivery: userInfo.delivery,
    },
    totalPrice,
    status: "pending",
  });

  return populate(order);
};

const getAllOrder = async (userId, querySearch, queryStatus, queryPage, queryLimit, querySort) => {
  const parsedPage = Number(queryPage ?? 1);
  const parsedLimit = Number(queryLimit ?? 12);

  if (!Number.isInteger(parsedPage) || parsedPage < 1) throw new AppError("the page number should be positive", 400);
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
    throw new AppError("the page number should be positive", 400);
  }

  let rows = collections.orders.filter((order) => String(order.owner) === String(userId));

  if (querySearch) {
    const regex = new RegExp(escapeRegex(querySearch), "i");
    rows = rows.filter((order) => regex.test(order.userInfo.name) || regex.test(order.userInfo.city));
  }

  if (queryStatus) rows = rows.filter((order) => order.status === queryStatus);

  const allowedSortFields = ["totalPrice", "createdAt"];
  const sortField = allowedSortFields.includes(querySort) ? querySort : "createdAt";

  rows = [...rows].sort((a, b) =>
    sortField === "totalPrice"
      ? Number(b.totalPrice) - Number(a.totalPrice)
      : new Date(b.createdAt) - new Date(a.createdAt)
  );

  const total = rows.length;
  const start = (parsedPage - 1) * parsedLimit;

  return {
    orders: rows.slice(start, start + parsedLimit).map(populate),
    pagnition: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.ceil(total / parsedLimit),
    },
  };
};

const getOrderById = async (userId, orderId) => {
  if (!isId(orderId)) throw new AppError("Invalid order ID", 400);

  const order = collections.orders.find(
    (item) => String(item._id) === String(orderId) && String(item.owner) === String(userId)
  );

  if (!order) throw new AppError("Order not Founded", 404);

  return populate(order);
};

const updateOrderStatus = async (orderId, userId, data) => {
  const { status } = data || {};

  if (!STATUSES.includes(status)) throw new AppError("Invalid order status", 400);
  if (!isId(orderId)) throw new AppError("Invalid order ID", 400);

  const order = collections.orders.find(
    (item) => String(item._id) === String(orderId) && String(item.owner) === String(userId)
  );

  if (!order) throw new AppError("Any Order founded with this Id", 404);

  order.status = status;
  order.updatedAt = new Date().toISOString();

  return {
    message: "the status has been updated",
    order: populate(order),
  };
};

module.exports = {
  createOrder,
  getAllOrder,
  getOrderById,
  updateOrderStatus,
  STATUSES,
};
