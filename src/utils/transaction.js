const mongoose = require("mongoose");

/**
 * MongoDB transactions require a replica set (or mongos).
 * Local standalone `mongod` instances do not support them, so we detect
 * support once and transparently fall back to non-transactional writes.
 */
let cachedSupport = null;

const transactionsSupported = async () => {
  if (cachedSupport !== null) return cachedSupport;

  try {
    const admin = mongoose.connection.db.admin();
    const info = await admin.command({ hello: 1 });
    cachedSupport = Boolean(info.setName || info.msg === "isdbgrid");
  } catch {
    cachedSupport = false;
  }

  return cachedSupport;
};

/**
 * Runs `fn` inside a transaction when the deployment supports it,
 * otherwise runs it directly. `fn` always receives a session (or null).
 */
const runAtomically = async (fn) => {
  if (!(await transactionsSupported())) {
    return fn(null);
  }

  const session = await mongoose.startSession();

  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = { transactionsSupported, runAtomically };
