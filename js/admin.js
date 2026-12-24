(function () {
  const C = window.BBG_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const money = (n) => `${C.CURRENCY || "KSh"} ${Number(n).toLocaleString()}`;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (d) => new Date(d).toLocaleString();

  // Calls the API. Sends the admin cookie automatically (same site).
  async function api(path, opts = {}) {
    const r = await fetch(path, {
      method: opts.method || "GET",
      headers: opts.body ? { "Content-Type": "application/json" } : {},
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: "same-origin",
    });
    let data = null;
    try { data = await r.json(); } catch (e) { /* empty reply */ }
    if (r.status === 401 && path !== "/api/login") showLogin();
    if (!r.ok) throw new Error((data && data.error) || "Something went wrong. Please try again.");
    return data;
  }

  function setMsg(el, ok, text) {
    el.className = "msg " + (ok ? "ok" : "err");
    el.textContent = text;
  }

  // ----- Sign in / out -----
  function showDash() { $("login").classList.add("hidden"); $("dash").classList.remove("hidden"); loadTab(activeTab()); }
  function showLogin() { $("dash").classList.add("hidden"); $("login").classList.remove("hidden"); }

  $("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("login-msg");
    msg.className = "msg";
    try {
      await api("/api/login", { method: "POST", body: { password: $("l-pass").value } });
      $("l-pass").value = "";
      showDash();
    } catch (err) {
      setMsg(msg, false, err.message);
    }
  });

  $("logout").addEventListener("click", async () => {
    try { await api("/api/logout", { method: "POST" }); } catch (e) { /* ignore */ }
    showLogin();
  });

  // ----- Tabs -----
  function activeTab() {
    const b = document.querySelector(".tabs button.active");
    return b ? b.dataset.tab : "bookings";
  }
  document.querySelectorAll(".tabs button").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("active", x === b));
      document.querySelectorAll("[id^='tab-']").forEach((t) => t.classList.toggle("hidden", t.id !== "tab-" + b.dataset.tab));
      loadTab(b.dataset.tab);
    });
  });
  function loadTab(name) {
    if (name === "bookings") loadBookings();
    if (name === "services") loadServices();
    if (name === "gallery") loadGallery();
    if (name === "products") loadProducts();
    if (name === "orders") loadOrders();
  }

  // ----- Photos: resized in the browser, then saved to the site -----
  function fileToJpegBase64(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const max = 1400;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.85).split(",")[1]);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read that photo. Try another.")); };
      img.src = url;
    });
  }
  async function uploadPhoto(file) {
    const data = await fileToJpegBase64(file);
    const r = await api("/api/manage?type=upload", { method: "POST", body: { data } });
    return r.path;
  }
  const thumb = (src, alt) => src ? `<img src="${esc(src)}" alt="${esc(alt)}" style="width:56px;height:56px;object-fit:cover;border-radius:8px">` : "";

  // ----- Bookings -----
  async function loadBookings() {
    const st = $("status-filter").value;
    const body = $("bookings-body");
    try {
      const rows = await api("/api/manage?type=bookings" + (st ? "&status=" + encodeURIComponent(st) : ""));
      if (!rows.length) { body.innerHTML = '<tr><td colspan="5">No bookings yet.</td></tr>'; return; }
      body.innerHTML = rows.map((r) => `
        <tr>
          <td>${esc(r.booking_date)} ${esc(String(r.booking_time).slice(0, 5))}</td>
          <td>${esc(r.customer_name)}<br><small>${esc(r.phone)}${r.email ? " · " + esc(r.email) : ""}</small></td>
          <td>${esc(r.service_name || "-")}${r.notes ? `<br><small>${esc(r.notes)}</small>` : ""}</td>
          <td>${statusSelect("bookings", r.id, r.status, ["pending", "confirmed", "completed", "cancelled"])}</td>
          <td></td>
        </tr>`).join("");
    } catch (err) {
      body.innerHTML = `<tr><td colspan="5">${esc(err.message)}</td></tr>`;
    }
  }
  function statusSelect(type, id, current, options) {
    return `<select data-status-type="${type}" data-id="${esc(id)}" style="width:auto">${options.map((o) =>
      `<option ${o === current ? "selected" : ""}>${o}</option>`).join("")}</select>`;
  }
  document.addEventListener("change", async (e) => {
    const t = e.target;
    if (!t.dataset.statusType) return;
    try {
      await api(`/api/manage?type=${t.dataset.statusType}&id=${t.dataset.id}`, { method: "PATCH", body: { status: t.value } });
    } catch (err) {
      alert(err.message);
      loadTab(t.dataset.statusType);
    }
  });
  $("refresh").addEventListener("click", loadBookings);
  $("status-filter").addEventListener("change", loadBookings);

  // ----- Services -----
  async function loadServices() {
    const body = $("services-body");
    try {
      const rows = await api("/api/manage?type=services");
      body.innerHTML = rows.length ? rows.map((s) => `
        <tr>
          <td>${thumb(s.image_url, s.name)} ${esc(s.name)}</td>
          <td>${money(s.price)}</td>
          <td>${s.duration_minutes} min</td>
          <td>${s.active ? "Yes" : "No"}</td>
          <td><button class="btn small outline" data-edit-service="${esc(s.id)}">Edit</button>
              <button class="btn small outline" data-del="services" data-id="${esc(s.id)}">Delete</button></td>
        </tr>`).join("") : '<tr><td colspan="5">No services yet.</td></tr>';
      window._services = rows;
    } catch (err) {
      body.innerHTML = `<tr><td colspan="5">${esc(err.message)}</td></tr>`;
    }
  }
  function resetService() {
    $("service-form").reset();
    $("sf-id").value = ""; $("sf-image-url").value = ""; $("sf-duration").value = "60";
    $("sf-active").checked = true; $("sf-title").textContent = "Add service";
    $("sf-cancel").classList.add("hidden");
  }
  $("sf-cancel").addEventListener("click", resetService);
  $("services-body").addEventListener("click", (e) => {
    const id = e.target.dataset.editService;
    if (!id) return;
    const s = (window._services || []).find((x) => x.id === id);
    if (!s) return;
    $("sf-id").value = s.id; $("sf-name").value = s.name; $("sf-price").value = s.price;
    $("sf-duration").value = s.duration_minutes; $("sf-desc").value = s.description || "";
    $("sf-active").checked = s.active; $("sf-image-url").value = s.image_url || "";
    $("sf-title").textContent = "Edit service"; $("sf-cancel").classList.remove("hidden");
    $("service-form").scrollIntoView({ behavior: "smooth" });
  });
  $("service-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("sf-msg");
    const btn = e.target.querySelector("button");
    btn.disabled = true; msg.className = "msg";
    try {
      let image = $("sf-image-url").value;
      const file = $("sf-image").files[0];
      if (file) image = await uploadPhoto(file);
      const body = {
        name: $("sf-name").value.trim(), price: $("sf-price").value, duration_minutes: $("sf-duration").value,
        description: $("sf-desc").value.trim(), image_url: image, active: $("sf-active").checked,
      };
      const id = $("sf-id").value;
      if (id) await api(`/api/manage?type=services&id=${id}`, { method: "PUT", body });
      else await api("/api/manage?type=services", { method: "POST", body });
      const wasEdit = !!id;
      resetService();
      setMsg(msg, true, wasEdit ? "Service updated." : "Service added.");
      loadServices();
    } catch (err) {
      setMsg(msg, false, err.message);
    } finally { btn.disabled = false; }
  });

  // ----- Gallery -----
  async function loadGallery() {
    const box = $("gallery-admin");
    try {
      const rows = await api("/api/manage?type=gallery");
      box.innerHTML = rows.length ? rows.map((g) => `
        <div class="card" style="padding:8px">
          <img src="${esc(g.image_url)}" alt="${esc(g.caption || "")}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:6px">
            <small>${esc(g.caption || "")}</small>
            <button class="btn small outline" data-del="gallery" data-id="${esc(g.id)}">Delete</button>
          </div>
        </div>`).join("") : "<p>No photos yet.</p>";
    } catch (err) {
      box.innerHTML = `<p>${esc(err.message)}</p>`;
    }
  }
  $("gallery-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("gf-msg");
    const btn = e.target.querySelector("button");
    btn.disabled = true; msg.className = "msg";
    try {
      const image = await uploadPhoto($("gf-file").files[0]);
      await api("/api/manage?type=gallery", { method: "POST", body: { image_url: image, caption: $("gf-caption").value.trim() } });
      e.target.reset();
      setMsg(msg, true, "Photo added.");
      loadGallery();
    } catch (err) {
      setMsg(msg, false, err.message);
    } finally { btn.disabled = false; }
  });

  // ----- Products -----
  async function loadProducts() {
    const body = $("products-body");
    try {
      const rows = await api("/api/manage?type=products");
      body.innerHTML = rows.length ? rows.map((p) => `
        <tr>
          <td>${thumb(p.image_url, p.name)} ${esc(p.name)}</td>
          <td>${money(p.price)}</td>
          <td>${p.stock}</td>
          <td>${p.active ? "Yes" : "No"}</td>
          <td><button class="btn small outline" data-edit-product="${esc(p.id)}">Edit</button>
              <button class="btn small outline" data-del="products" data-id="${esc(p.id)}">Delete</button></td>
        </tr>`).join("") : '<tr><td colspan="5">No products yet.</td></tr>';
      window._products = rows;
    } catch (err) {
      body.innerHTML = `<tr><td colspan="5">${esc(err.message)}</td></tr>`;
    }
  }
  function resetProduct() {
    $("product-form").reset();
    $("pf-id").value = ""; $("pf-image-url").value = ""; $("pf-stock").value = "10";
    $("pf-active").checked = true; $("pf-title").textContent = "Add product";
    $("pf-cancel").classList.add("hidden");
  }
  $("pf-cancel").addEventListener("click", resetProduct);
  $("products-body").addEventListener("click", (e) => {
    const id = e.target.dataset.editProduct;
    if (!id) return;
    const p = (window._products || []).find((x) => x.id === id);
    if (!p) return;
    $("pf-id").value = p.id; $("pf-name").value = p.name; $("pf-price").value = p.price;
    $("pf-stock").value = p.stock; $("pf-desc").value = p.description || "";
    $("pf-active").checked = p.active; $("pf-image-url").value = p.image_url || "";
    $("pf-title").textContent = "Edit product"; $("pf-cancel").classList.remove("hidden");
    $("product-form").scrollIntoView({ behavior: "smooth" });
  });
  $("product-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("pf-msg");
    const btn = e.target.querySelector("button");
    btn.disabled = true; msg.className = "msg";
    try {
      let image = $("pf-image-url").value;
      const file = $("pf-image").files[0];
      if (file) image = await uploadPhoto(file);
      const body = {
        name: $("pf-name").value.trim(), price: $("pf-price").value, stock: $("pf-stock").value,
        description: $("pf-desc").value.trim(), image_url: image, active: $("pf-active").checked,
      };
      const id = $("pf-id").value;
      if (id) await api(`/api/manage?type=products&id=${id}`, { method: "PUT", body });
      else await api("/api/manage?type=products", { method: "POST", body });
      const wasEdit = !!id;
      resetProduct();
      setMsg(msg, true, wasEdit ? "Product updated." : "Product added.");
      loadProducts();
    } catch (err) {
      setMsg(msg, false, err.message);
    } finally { btn.disabled = false; }
  });

  // Delete buttons for services, products and gallery
  document.addEventListener("click", async (e) => {
    const t = e.target;
    if (!t.dataset.del) return;
    if (!confirm("Delete this? This cannot be undone.")) return;
    try {
      await api(`/api/manage?type=${t.dataset.del}&id=${t.dataset.id}`, { method: "DELETE" });
      loadTab(t.dataset.del === "gallery" ? "gallery" : t.dataset.del);
    } catch (err) {
      alert(err.message);
    }
  });

  // ----- Orders -----
  async function loadOrders() {
    const st = $("order-filter").value;
    const body = $("orders-body");
    try {
      const rows = await api("/api/manage?type=orders" + (st ? "&status=" + encodeURIComponent(st) : ""));
      if (!rows.length) { body.innerHTML = '<tr><td colspan="6">No orders yet.</td></tr>'; return; }
      body.innerHTML = rows.map((o) => `
        <tr>
          <td>${esc(when(o.created_at))}</td>
          <td>${esc(o.customer_name)}<br><small>${esc(o.phone)}${o.email ? " · " + esc(o.email) : ""}</small><br><small>${esc(o.address)}</small></td>
          <td>${(o.items || []).map((i) => `${esc(i.name)} × ${esc(i.qty)}`).join("<br>")}</td>
          <td>${money(o.total)}</td>
          <td>${statusSelect("orders", o.id, o.status, ["new", "confirmed", "delivered", "cancelled"])}</td>
          <td></td>
        </tr>`).join("");
    } catch (err) {
      body.innerHTML = `<tr><td colspan="6">${esc(err.message)}</td></tr>`;
    }
  }
  $("order-refresh").addEventListener("click", loadOrders);
  $("order-filter").addEventListener("change", loadOrders);

  // ----- Start -----
  api("/api/me").then(showDash).catch(showLogin);
})();
