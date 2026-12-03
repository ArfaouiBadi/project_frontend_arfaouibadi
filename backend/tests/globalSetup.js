// Starts one in-memory MongoDB for the whole run. Runs outside Jest's sandbox,
// where mongodb-memory-server works reliably.
const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async () => {
  const mongo = await MongoMemoryServer.create();
  globalThis.__MONGO__ = mongo;
  process.env.MONGO_TEST_URI = mongo.getUri();
};
