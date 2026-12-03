// Test helper: spins up a throwaway in-memory MongoDB so tests never touch a real database.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { readCsv, seedSections } = require('../src/scripts/seed');

let mongod;

async function connect() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
}

async function close() {
  await mongoose.disconnect();
  await mongod.stop();
}

async function seed() {
  await seedSections(readCsv());
}

module.exports = { connect, close, seed };
