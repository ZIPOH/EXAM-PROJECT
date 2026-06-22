const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const authController = require("./controllers/authController");
const profileController = require("./controllers/profileController");
const propertyController = require("./controllers/propertyController");
const { readJson, sendError } = require("./utils/response");
const { verifyToken } = require("./utils/security");

const port = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, "..", "public");

const routes = [];

function route(method, pattern, handler, options = {}) {
  const keys = [];
  const regex = new RegExp(`^${pattern.replace(/:([^/]+)/g, (_, key) => {
    keys.push(key);
    return "([^/]+)";
  })}$`);
  routes.push({ method, regex, keys, handler, options });
}

function auth(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const user = verifyToken(token);
  if (!user) {
    const error = new Error("A valid authorization token is required");
    error.status = 401;
    throw error;
  }
  req.user = user;
}

function contentType(filePath) {
  const ext = path.extname(filePath);
  return {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml"
  }[ext] || "application/octet-stream";
}

function serveStatic(req, res, pathname) {
  let filePath = path.join(publicDir, pathname === "/" ? "index.html" : pathname);
  if (!filePath.startsWith(publicDir)) {
    sendError(res, 403, "Forbidden");
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(publicDir, "index.html");
  }
  res.writeHead(200, { "Content-Type": contentType(filePath) });
  fs.createReadStream(filePath).pipe(res);
}

route("POST", "/api/auth/register", authController.register);
route("POST", "/api/auth/login", authController.login);
route("GET", "/api/profile", profileController.me, { auth: true });
route("PUT", "/api/profile", profileController.update, { auth: true });
route("PUT", "/api/profile/password", profileController.password, { auth: true });
route("GET", "/api/properties", propertyController.list);
route("GET", "/api/properties/mine", propertyController.mine, { auth: true });
route("POST", "/api/properties", propertyController.create, { auth: true });
route("PUT", "/api/properties/:id", propertyController.update, { auth: true });
route("DELETE", "/api/properties/:id", propertyController.remove, { auth: true });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (!url.pathname.startsWith("/api/")) {
      serveStatic(req, res, url.pathname);
      return;
    }

    const match = routes.find((item) => item.method === req.method && item.regex.test(url.pathname));
    if (!match) {
      sendError(res, 404, "Route not found");
      return;
    }

    const values = url.pathname.match(match.regex).slice(1);
    req.params = Object.fromEntries(match.keys.map((key, index) => [key, decodeURIComponent(values[index])]));
    req.query = Object.fromEntries(url.searchParams.entries());
    req.body = ["POST", "PUT", "PATCH"].includes(req.method) ? await readJson(req) : {};

    if (match.options.auth) auth(req);
    match.handler(req, res);
  } catch (error) {
    sendError(res, error.status || 500, error.message || "Server error", error.details);
  }
});

server.listen(port, () => {
  console.log(`PropSpace is running at http://localhost:${port}`);
});
