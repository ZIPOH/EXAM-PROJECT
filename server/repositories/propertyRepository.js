const { id, readStore, writeStore } = require("./jsonStore");

function list(filters = {}) {
  let properties = readStore().properties;
  if (filters.city) {
    properties = properties.filter((property) => property.city.toLowerCase().includes(filters.city.toLowerCase()));
  }
  if (filters.minPrice) properties = properties.filter((property) => property.price >= Number(filters.minPrice));
  if (filters.maxPrice) properties = properties.filter((property) => property.price <= Number(filters.maxPrice));
  return properties.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function listByAuthor(authorId) {
  return list().filter((property) => property.authorId === authorId);
}

function findById(propertyId) {
  return readStore().properties.find((property) => property.id === propertyId) || null;
}

function create(property) {
  const data = readStore();
  const now = new Date().toISOString();
  const record = { id: id(), createdAt: now, updatedAt: now, ...property };
  data.properties.push(record);
  writeStore(data);
  return record;
}

function update(propertyId, patch) {
  const data = readStore();
  const index = data.properties.findIndex((property) => property.id === propertyId);
  if (index === -1) return null;

  data.properties[index] = { ...data.properties[index], ...patch, updatedAt: new Date().toISOString() };
  writeStore(data);
  return data.properties[index];
}

function remove(propertyId) {
  const data = readStore();
  const next = data.properties.filter((property) => property.id !== propertyId);
  if (next.length === data.properties.length) return false;
  data.properties = next;
  writeStore(data);
  return true;
}

module.exports = { create, findById, list, listByAuthor, remove, update };
