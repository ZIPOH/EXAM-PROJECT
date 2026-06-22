function requiredString(value, name, min = 1) {
  if (typeof value !== "string" || value.trim().length < min) {
    return `${name} is required`;
  }
  return null;
}

function validEmail(email) {
  return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function propertyErrors(input) {
  const errors = [
    requiredString(input.title, "Title", 3),
    requiredString(input.description, "Description", 10),
    requiredString(input.city, "City", 2),
    requiredString(input.country, "Country", 2)
  ].filter(Boolean);

  if (!["Apartment", "House", "Studio"].includes(input.propertyType)) {
    errors.push("Property type must be Apartment, House, or Studio");
  }

  const price = Number(input.price);
  if (!Number.isFinite(price) || price <= 0) errors.push("Price must be greater than zero");

  if (input.imageUrls && !Array.isArray(input.imageUrls)) {
    errors.push("Image URLs must be an array");
  }

  return errors;
}

function publicUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

module.exports = { propertyErrors, publicUser, requiredString, validEmail };
