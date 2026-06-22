const { createElement: h, useEffect, useState } = React;

const money = (value) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

function readSession() {
  return {
    token: localStorage.getItem("propspace_token") || "",
    user: JSON.parse(localStorage.getItem("propspace_user") || "null")
  };
}

function Message({ children, type = "error" }) {
  return children ? h("div", { className: `message ${type}` }, children) : null;
}

function Field({ label, children, full = false }) {
  return h("label", { className: full ? "full" : "" }, label, children);
}

function PropertyCard({ property, editable, onEdit, onDelete }) {
  return h("article", { className: "property-card" },
    h("img", {
      alt: property.title,
      src: property.imageUrls?.[0] || "https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=900&q=80"
    }),
    h("div", { className: "property-body" },
      h("div", { className: "property-meta" }, `${property.propertyType} in ${property.city}, ${property.country}`),
      h("h3", null, property.title),
      h("p", null, property.description),
      h("strong", null, money(property.price)),
      editable && h("div", { className: "actions" },
        h("button", { className: "button secondary", onClick: () => onEdit(property) }, "Edit"),
        h("button", { className: "button danger", onClick: () => onDelete(property.id) }, "Delete")
      )
    )
  );
}

function App() {
  const [route, setRoute] = useState(location.hash.replace("#", "") || "/");
  const [session, setSessionState] = useState(readSession);

  useEffect(() => {
    const onHash = () => setRoute(location.hash.replace("#", "") || "/");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  function setSession(data) {
    localStorage.setItem("propspace_token", data.token);
    localStorage.setItem("propspace_user", JSON.stringify(data.user));
    setSessionState(data);
  }

  function logout() {
    localStorage.removeItem("propspace_token");
    localStorage.removeItem("propspace_user");
    setSessionState({ token: "", user: null });
    location.hash = "#/login";
  }

  async function api(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (session.token) headers.Authorization = `Bearer ${session.token}`;
    const response = await fetch(path, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.details?.join(", ") || data.error || "Network request failed");
    return data;
  }

  let screen = h(Home, { api });
  if (route === "/login") screen = h(AuthScreen, { mode: "login", api, setSession });
  if (route === "/register") screen = h(AuthScreen, { mode: "register", api, setSession });
  if (route === "/dashboard") screen = session.token
    ? h(Dashboard, { api, session, setSessionState })
    : h(AuthScreen, { mode: "login", api, setSession, notice: "Please log in to access your dashboard." });

  return h("div", { className: "app" },
    h("header", { className: "topbar" },
      h("a", { className: "brand", href: "#/" }, "PropSpace"),
      h("nav", null,
        h("a", { href: "#/" }, "Explore"),
        session.token && h("a", { href: "#/dashboard" }, "Dashboard"),
        !session.token && h("a", { href: "#/login" }, "Login"),
        session.token && h("button", { className: "linklike", onClick: logout }, "Logout")
      )
    ),
    h("main", { className: "view" }, screen)
  );
}

function Home({ api }) {
  const [filters, setFilters] = useState({ city: "", minPrice: "", maxPrice: "" });
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("Loading...");
  const [error, setError] = useState("");

  async function load(nextFilters = filters) {
    setError("");
    setStatus("Loading...");
    const params = new URLSearchParams(Object.entries(nextFilters).filter(([, value]) => value));
    try {
      const data = await api(`/api/properties?${params}`);
      setItems(data.properties);
      setStatus(data.properties.length ? "" : "No properties match your search yet.");
    } catch (err) {
      setItems([]);
      setStatus("");
      setError(err.message);
    }
  }

  useEffect(() => { load(); }, []);

  function submit(event) {
    event.preventDefault();
    load(filters);
  }

  function update(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  return h(React.Fragment, null,
    h("section", { className: "hero" },
      h("div", null,
        h("h1", null, "PropSpace"),
        h("p", null, "Find rentals and homes for sale, then manage your own portfolio from one dashboard.")
      )
    ),
    h("form", { className: "toolbar", onSubmit: submit },
      h(Field, { label: "City" }, h("input", { name: "city", value: filters.city, onChange: update, placeholder: "Lagos, Abuja, Accra" })),
      h(Field, { label: "Min price" }, h("input", { name: "minPrice", type: "number", min: "0", value: filters.minPrice, onChange: update })),
      h(Field, { label: "Max price" }, h("input", { name: "maxPrice", type: "number", min: "0", value: filters.maxPrice, onChange: update })),
      h("button", { className: "button" }, "Search")
    ),
    h("div", { className: "status" }, status),
    h(Message, null, error),
    h("section", { className: "grid" }, items.map((property) => h(PropertyCard, { key: property.id, property })))
  );
}

function AuthScreen({ mode, api, setSession, notice }) {
  const isLogin = mode === "login";
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const data = await api(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      setSession(data);
      location.hash = "#/dashboard";
    } catch (err) {
      setError(err.message);
    }
  }

  return h("section", { className: "panel" },
    h("h1", null, isLogin ? "Login" : "Create Account"),
    h(Message, { type: "success" }, notice),
    h("form", { className: "form-grid", onSubmit: submit },
      !isLogin && h(Field, { label: "Username" }, h("input", { name: "username", minLength: "3", required: true })),
      h(Field, { label: "Email" }, h("input", { name: "email", type: "email", required: true })),
      h(Field, { label: "Password" }, h("input", { name: "password", type: "password", minLength: "6", required: true })),
      h("button", { className: "button full" }, isLogin ? "Login" : "Register")
    ),
    h(Message, null, error),
    h("p", null,
      isLogin ? "Need an account? " : "Already registered? ",
      h("a", { href: `#/${isLogin ? "register" : "login"}` }, isLogin ? "Register" : "Login")
    )
  );
}

const blankProperty = {
  title: "",
  price: "",
  city: "",
  country: "",
  propertyType: "Apartment",
  imageUrls: "",
  description: ""
};

function Dashboard({ api, session, setSessionState }) {
  const [form, setForm] = useState(blankProperty);
  const [editing, setEditing] = useState(null);
  const [mine, setMine] = useState([]);
  const [status, setStatus] = useState("Loading...");
  const [propertyMessage, setPropertyMessage] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profile, setProfile] = useState({
    username: session.user?.username || "",
    phone: session.user?.phone || "",
    avatarUrl: session.user?.avatarUrl || ""
  });

  async function loadMine() {
    setStatus("Loading...");
    try {
      const data = await api("/api/properties/mine");
      setMine(data.properties);
      setStatus(data.properties.length ? "" : "You have not created any listings yet.");
    } catch (err) {
      setStatus(err.message);
    }
  }

  useEffect(() => { loadMine(); }, []);

  function updateForm(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function saveProperty(event) {
    event.preventDefault();
    setPropertyMessage("");
    const body = { ...form, imageUrls: form.imageUrls.split(",").map((url) => url.trim()).filter(Boolean) };
    try {
      await api(editing ? `/api/properties/${editing}` : "/api/properties", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(body)
      });
      setForm(blankProperty);
      setEditing(null);
      setPropertyMessage("Listing saved.");
      await loadMine();
    } catch (err) {
      setPropertyMessage(err.message);
    }
  }

  function editProperty(property) {
    setEditing(property.id);
    setForm({ ...property, imageUrls: property.imageUrls.join(", ") });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteProperty(id) {
    await api(`/api/properties/${id}`, { method: "DELETE" });
    await loadMine();
  }

  async function saveProfile(event) {
    event.preventDefault();
    setProfileMessage("");
    try {
      const data = await api("/api/profile", { method: "PUT", body: JSON.stringify(profile) });
      localStorage.setItem("propspace_user", JSON.stringify(data.user));
      setSessionState({ token: session.token, user: data.user });
      setProfileMessage("Profile updated.");
    } catch (err) {
      setProfileMessage(err.message);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setProfileMessage("");
    try {
      await api("/api/profile/password", {
        method: "PUT",
        body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))
      });
      event.currentTarget.reset();
      setProfileMessage("Password changed.");
    } catch (err) {
      setProfileMessage(err.message);
    }
  }

  return h("section", { className: "dashboard" },
    h("div", { className: "panel" }, h("h1", null, "Dashboard"), h("p", { className: "status" }, "Manage listings, profile settings, and password security.")),
    h("section", { className: "panel" },
      h("h2", null, editing ? "Update Listing" : "Create Listing"),
      h("form", { className: "form-grid", onSubmit: saveProperty },
        h(Field, { label: "Title" }, h("input", { name: "title", value: form.title, minLength: "3", required: true, onChange: updateForm })),
        h(Field, { label: "Price" }, h("input", { name: "price", type: "number", min: "1", value: form.price, required: true, onChange: updateForm })),
        h(Field, { label: "City" }, h("input", { name: "city", value: form.city, minLength: "2", required: true, onChange: updateForm })),
        h(Field, { label: "Country" }, h("input", { name: "country", value: form.country, minLength: "2", required: true, onChange: updateForm })),
        h(Field, { label: "Property type" }, h("select", { name: "propertyType", value: form.propertyType, required: true, onChange: updateForm },
          ["Apartment", "House", "Studio"].map((item) => h("option", { key: item }, item))
        )),
        h(Field, { label: "Image URLs" }, h("input", { name: "imageUrls", value: form.imageUrls, onChange: updateForm, placeholder: "Separate multiple URLs with commas" })),
        h(Field, { label: "Description", full: true }, h("textarea", { name: "description", value: form.description, minLength: "10", required: true, onChange: updateForm })),
        h("div", { className: "actions full" },
          h("button", { className: "button" }, editing ? "Save Changes" : "Create Listing"),
          h("button", { type: "button", className: "button secondary", onClick: () => { setForm(blankProperty); setEditing(null); } }, "Clear")
        )
      ),
      h(Message, { type: propertyMessage === "Listing saved." ? "success" : "error" }, propertyMessage)
    ),
    h("section", { className: "panel" },
      h("h2", null, "My Listings"),
      h("div", { className: "status" }, status),
      h("div", { className: "grid" }, mine.map((property) => h(PropertyCard, {
        key: property.id,
        property,
        editable: true,
        onEdit: editProperty,
        onDelete: deleteProperty
      })))
    ),
    h("section", { className: "panel" },
      h("h2", null, "Profile Settings"),
      h("form", { className: "form-grid", onSubmit: saveProfile },
        h(Field, { label: "Username" }, h("input", { value: profile.username, minLength: "3", required: true, onChange: (e) => setProfile({ ...profile, username: e.target.value }) })),
        h(Field, { label: "Phone" }, h("input", { value: profile.phone, onChange: (e) => setProfile({ ...profile, phone: e.target.value }) })),
        h(Field, { label: "Avatar URL", full: true }, h("input", { value: profile.avatarUrl, onChange: (e) => setProfile({ ...profile, avatarUrl: e.target.value }) })),
        h("button", { className: "button full" }, "Update Profile")
      ),
      h("form", { className: "form-grid", onSubmit: changePassword },
        h(Field, { label: "Old password" }, h("input", { name: "oldPassword", type: "password", required: true })),
        h(Field, { label: "New password" }, h("input", { name: "newPassword", type: "password", minLength: "6", required: true })),
        h("button", { className: "button secondary full" }, "Change Password")
      ),
      h(Message, { type: profileMessage.endsWith(".") ? "success" : "error" }, profileMessage)
    )
  );
}

ReactDOM.createRoot(document.querySelector("#root")).render(h(App));
