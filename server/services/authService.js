const users = require("../repositories/userRepository");
const { createToken, hashPassword, verifyPassword } = require("../utils/security");
const { publicUser, validEmail } = require("../utils/validation");

function register(input) {
  const errors = [];
  if (!validEmail(input.email)) errors.push("A valid email is required");
  if (!input.username || input.username.trim().length < 3) errors.push("Username must be at least 3 characters");
  if (!input.password || input.password.length < 6) errors.push("Password must be at least 6 characters");
  if (validEmail(input.email) && users.findByEmail(input.email)) errors.push("Email is already registered");

  if (errors.length) {
    const error = new Error("Invalid registration details");
    error.status = 400;
    error.details = errors;
    throw error;
  }

  const user = users.create({
    email: input.email.trim().toLowerCase(),
    username: input.username.trim(),
    phone: "",
    avatarUrl: "",
    passwordHash: hashPassword(input.password)
  });

  return { token: createToken(user), user: publicUser(user) };
}

function login(input) {
  const user = users.findByEmail(input.email || "");
  if (!user || !verifyPassword(input.password || "", user.passwordHash)) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  return { token: createToken(user), user: publicUser(user) };
}

module.exports = { login, register };
