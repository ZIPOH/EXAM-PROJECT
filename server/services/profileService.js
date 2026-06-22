const users = require("../repositories/userRepository");
const { hashPassword, verifyPassword } = require("../utils/security");
const { publicUser } = require("../utils/validation");

function getProfile(userId) {
  const user = users.findById(userId);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
  return publicUser(user);
}

function updateProfile(userId, input) {
  const patch = {};
  if (typeof input.username === "string" && input.username.trim().length >= 3) patch.username = input.username.trim();
  if (typeof input.phone === "string") patch.phone = input.phone.trim();
  if (typeof input.avatarUrl === "string") patch.avatarUrl = input.avatarUrl.trim();

  const user = users.update(userId, patch);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
  return publicUser(user);
}

function changePassword(userId, input) {
  const user = users.findById(userId);
  if (!user) {
    const error = new Error("User not found");
    error.status = 404;
    throw error;
  }
  if (!verifyPassword(input.oldPassword || "", user.passwordHash)) {
    const error = new Error("Old password is incorrect");
    error.status = 403;
    throw error;
  }
  if (!input.newPassword || input.newPassword.length < 6) {
    const error = new Error("New password must be at least 6 characters");
    error.status = 400;
    throw error;
  }

  users.update(userId, { passwordHash: hashPassword(input.newPassword) });
  return { message: "Password updated successfully" };
}

module.exports = { changePassword, getProfile, updateProfile };
