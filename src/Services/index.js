/**
 * Service locator.
 *
 * Real mode  -> Mongoose backed services (MONGO_URL provided)
 * Demo mode  -> in-memory services with identical contracts (no MONGO_URL)
 */
const { useDemo } = require("../config");

const services = useDemo
  ? {
      Auth: require("../demo/Auth.Service"),
      Product: require("../demo/Product.Service"),
      Inventory: require("../demo/Inventory.Service"),
      Orders: require("../demo/Orders.Service"),
    }
  : {
      Auth: require("./Auth.Service"),
      Product: require("./Product.Service"),
      Inventory: require("./Inventory.Service"),
      Orders: require("./Orders.Service"),
    };

module.exports = services;
