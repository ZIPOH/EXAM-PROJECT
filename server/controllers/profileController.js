const profileService = require("../services/profileService");
const { sendJson } = require("../utils/response");

function me(req, res) {
  sendJson(res, 200, { user: profileService.getProfile(req.user.sub) });
}

function update(req, res) {
  sendJson(res, 200, { user: profileService.updateProfile(req.user.sub, req.body) });
}

function password(req, res) {
  sendJson(res, 200, profileService.changePassword(req.user.sub, req.body));
}

module.exports = { me, password, update };
