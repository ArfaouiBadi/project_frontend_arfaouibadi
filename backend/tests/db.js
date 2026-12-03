// Each test file gets its own database on the in-memory server started by globalSetup.js,
// so tests never touch Atlas and stay isolated from each other.
const os = require('os');
const crypto = require('crypto');
const mongoose = require('mongoose');

exports.connect = async () => {
  await mongoose.connect(process.env.MONGO_TEST_URI, {
    dbName: `test-${crypto.randomUUID()}`,
    // The driver loads `os` with a dynamic import(), which Jest's sandbox does not support;
    // without this the handshake is sent without client metadata and the server rejects it
    runtimeAdapters: { os },
  });
};

exports.clear = async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
};

exports.close = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};
