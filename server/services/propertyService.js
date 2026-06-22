const properties = require("../repositories/propertyRepository");
const { propertyErrors } = require("../utils/validation");

function cleanProperty(input, authorId) {
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    price: Number(input.price),
    city: input.city.trim(),
    country: input.country.trim(),
    propertyType: input.propertyType,
    imageUrls: Array.isArray(input.imageUrls)
      ? input.imageUrls.map((url) => String(url).trim()).filter(Boolean)
      : [],
    authorId
  };
}

function listPublic(filters) {
  return properties.list(filters);
}

function listMine(userId) {
  return properties.listByAuthor(userId);
}

function create(userId, input) {
  const errors = propertyErrors(input);
  if (errors.length) {
    const error = new Error("Invalid property payload");
    error.status = 400;
    error.details = errors;
    throw error;
  }
  return properties.create(cleanProperty(input, userId));
}

function update(userId, propertyId, input) {
  const existing = properties.findById(propertyId);
  if (!existing) {
    const error = new Error("Property not found");
    error.status = 404;
    throw error;
  }
  if (existing.authorId !== userId) {
    const error = new Error("Only the author can update this property");
    error.status = 403;
    throw error;
  }

  const merged = { ...existing, ...input };
  const errors = propertyErrors(merged);
  if (errors.length) {
    const error = new Error("Invalid property payload");
    error.status = 400;
    error.details = errors;
    throw error;
  }

  return properties.update(propertyId, cleanProperty(merged, userId));
}

function remove(userId, propertyId) {
  const existing = properties.findById(propertyId);
  if (!existing) {
    const error = new Error("Property not found");
    error.status = 404;
    throw error;
  }
  if (existing.authorId !== userId) {
    const error = new Error("Only the author can delete this property");
    error.status = 403;
    throw error;
  }
  properties.remove(propertyId);
  return { message: "Property deleted" };
}

module.exports = { create, listMine, listPublic, remove, update };
