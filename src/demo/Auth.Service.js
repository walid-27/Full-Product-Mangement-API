const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { collections, clone, insert } = require("./store");
const AppError = require("../utils/AppError");
const { SECRET_JWT } = require("../config");

const register = async (data) => {
  const { name, email, password } = data || {};

  if (!email || !password) throw new AppError("Email and password are required", 400);

  const checkExsitUser = collections.users.find((user) => user.email === String(email).trim());

  if (checkExsitUser) {
    throw new AppError("this user allready exsit", 400);
  }

  const HashPassword = await bcrypt.hash(password, 10);

  insert("users", {
    name: name,
    email: String(email).trim(),
    password: HashPassword,
  });

  return { name, email };
};

const login = async (data) => {
  const { email, password } = data || {};

  const findUser = collections.users.find((user) => user.email === String(email).trim());

  if (!findUser) {
    throw new AppError("The email or Password is invalaid", 400);
  }

  const comparePassword = await bcrypt.compare(password || "", findUser.password);

  if (!comparePassword) {
    throw new AppError("The email or Password is invalaid", 400);
  }

  const token = jwt.sign({ userId: findUser._id, email: findUser.email }, SECRET_JWT, {
    expiresIn: "12h",
  });

  return { name: findUser.name, email: findUser.email, token };
};

/** Used by the auth middleware enricher (GET /auth/me). */
const profile = (userId) => {
  const user = collections.users.find((item) => String(item._id) === String(userId));
  if (!user) throw new AppError("User not found", 404);
  return clone({ _id: user._id, name: user.name, email: user.email, createdAt: user.createdAt });
};

module.exports = { register, login, profile };
