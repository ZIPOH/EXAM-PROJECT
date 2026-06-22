const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const dataDir = path.join(__dirname, "..", "..", "data");
const dbFile = path.join(dataDir, "db.json");

const initialData = { users: [], properties: [] };

function ensureStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, JSON.stringify(initialData, null, 2));
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(dbFile, "utf8"));
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(dbFile, JSON.stringify(data, null, 2));
}

function id() {
  return crypto.randomUUID();
}

module.exports = { id, readStore, writeStore };
