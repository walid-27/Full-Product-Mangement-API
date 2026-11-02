/**
 * Runtime configuration for the API.
 *
 * DEMO MODE
 * ---------
 * When `MONGO_URL` is not provided the API boots with an in-memory data layer
 * (see `src/demo`) that mirrors the real services exactly (same routes, same
 * validation, same response shapes). This lets the frontend run anywhere
 * without a MongoDB instance. Data is kept in memory and reset on restart.
 *
 * As soon as `MONGO_URL` is set the real Mongoose services are used instead.
 */
const useDemo = !process.env.MONGO_URL;

// Never ship a real secret in code: this fallback only exists so the project
// can be started locally without a .env file.
if (!process.env.SECRET_JWT) {
  process.env.SECRET_JWT = "dev-only-secret-change-me";
}

module.exports = {
  useDemo,
  SECRET_JWT: process.env.SECRET_JWT,
  PORT: process.env.PORT || 5000,
};
