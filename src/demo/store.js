/**
 * In-memory data store used when the API runs without MongoDB (demo mode).
 * It exposes the exact same behaviour as the Mongoose models for the subset
 * of operations the API needs, so the frontend can be developed/demoed
 * anywhere. Data lives in RAM and resets when the server restarts.
 */
const crypto = require("crypto");

const collections = {
  users: [],
  products: [],
  movements: [],
  orders: [],
};

const newId = () => crypto.randomBytes(12).toString("hex");

const isId = (value) => typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);

const now = () => new Date().toISOString();

const clone = (value) => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

/** Inserts a document and returns the stored copy. */
const insert = (collection, doc) => {
  const timestamp = now();
  const record = {
    _id: newId(),
    createdAt: timestamp,
    updatedAt: timestamp,
    ...doc,
  };

  collections[collection].push(record);
  return clone(record);
};

const findProduct = (id, owner) =>
  collections.products.find((product) => String(product._id) === String(id) && String(product.owner) === String(owner));

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
  collections,
  newId,
  isId,
  now,
  clone,
  insert,
  findProduct,
  escapeRegex,
};
