const mongoose = require('mongoose');

async function connectDB(uri) {
  const connectionUri = uri || process.env.MONGO_URI;
  if (!connectionUri) {
    throw new Error('MONGO_URI is required');
  }
  await mongoose.connect(connectionUri);
  return mongoose.connection;
}

module.exports = connectDB;