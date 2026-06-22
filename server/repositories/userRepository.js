const { id, readStore, writeStore } = require("./jsonStore");

function findByEmail(email) {
  return readStore().users.find((user) => user.email.toLowerCase() === email.toLowerCase()) || null;
}

function findById(userId) {
  return readStore().users.find((user) => user.id === userId) || null;
}

function create(user) {
  const data = readStore();
  const now = new Date().toISOString();
  const record = { id: id(), createdAt: now, updatedAt: now, ...user };
  data.users.push(record);
  writeStore(data);
  return record;
}

function update(userId, patch) {
  const data = readStore();
  const index = data.users.findIndex((user) => user.id === userId);
  if (index === -1) return null;

  data.users[index] = { ...data.users[index], ...patch, updatedAt: new Date().toISOString() };
  writeStore(data);
  return data.users[index];
}

module.exports = { create, findByEmail, findById, update };
