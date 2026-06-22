const propertyService = require("../services/propertyService");
const { sendJson } = require("../utils/response");

function list(req, res) {
  sendJson(res, 200, { properties: propertyService.listPublic(req.query) });
}

function mine(req, res) {
  sendJson(res, 200, { properties: propertyService.listMine(req.user.sub) });
}

function create(req, res) {
  sendJson(res, 201, { property: propertyService.create(req.user.sub, req.body) });
}

function update(req, res) {
  sendJson(res, 200, { property: propertyService.update(req.user.sub, req.params.id, req.body) });
}

function remove(req, res) {
  sendJson(res, 200, propertyService.remove(req.user.sub, req.params.id));
}

module.exports = { create, list, mine, remove, update };
