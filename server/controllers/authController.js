const authService = require("../services/authService");
const { sendJson } = require("../utils/response");

function register(req, res) {
  sendJson(res, 201, authService.register(req.body));
}

function login(req, res) {
  sendJson(res, 200, authService.login(req.body));
}

module.exports = { login, register };
