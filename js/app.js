(function () {
  const C = window.BBG_CONFIG;
  // Refresh or reopen the page: always start at the top, not where you left off
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("load", () => {
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    window.scrollTo(0, 0);
  });
  // Tapping the logo reloads the app and goes to the top
  document.addEventListener("click", (e) => {
    if (e.target.closest(".hs-logo")) { e.preventDefault(); location.href = location.pathname; }
  });
  const $ = (id) => document.getElementById(id);
  const money = (n) => `${C.CURRENCY} ${Number(n).toLocaleString()}`;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Calls our own API (Neon database). Throws with the server's message on failure.
  async function api(path, body) {
    const opts = body
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : { method: "GET" };
    const r = await fetch(path, opts);
    let data = null;
    try { data = await r.json(); } catch (e) { /* empty or non-JSON reply */ }
    if (!r.ok) throw new Error((data && data.error) || "Request failed");
    return data;
  }

  // Contact links
  $("yr").textContent = new Date().getFullYear();
  const waUrl = `https://wa.me/${C.WHATSAPP}?text=${encodeURIComponent("Hello Bremoh Beauty Glow, I'd like to book an appointment.")}`;
  $("wa-link").href = waUrl;
  $("wa-float").href = waUrl;
  $("hero-wa").href = waUrl;
  if ($("hero-wa-desk")) $("hero-wa-desk").href = waUrl;
  $("mobile-wa").href = waUrl;
  $("tel-link").href = `tel:${C.PHONE_DISPLAY.replace(/\s/g, "")}`;
  $("tel-link").textContent = C.PHONE_DISPLAY;
  $("mail-link").href = `mailto:${C.EMAIL}`;
  $("mail-link").textContent = C.EMAIL;

  // Booking dates cannot be in the past
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  $("date").min = today.toISOString().slice(0, 10);

  async function loadServices() {
    let data;
    try {
      data = await api("/api/services");
    } catch (err) {
      console.error("Services error:", err);
      $("services-grid").innerHTML = `<p class="section-sub">Could not load services. (${esc(err.message)})</p>`;
      return;
    }
    if (!data.length) { $("services-grid").innerHTML = '<p class="section-sub">Services coming soon.</p>'; return; }

    $("services-grid").innerHTML = data.map((s) => `
      <div class="card">
        <div class="img">${s.image_url ? `<img src="${esc(s.image_url)}" alt="${esc(s.name)}" loading="lazy">` : "&#10024;"}</div>
        <div class="body">
          <h3>${esc(s.name)}</h3>
          <p>${esc(s.description)}</p>
          <div class="meta"><span class="price">${money(s.price)}</span><span>${s.duration_minutes} min</span></div>
          <a href="#book" class="btn small" data-service="${esc(s.id)}" style="margin-top:12px">Book this</a>
        </div>
      </div>`).join("");

    $("service").innerHTML = '<option value="">Select a service</option>' +
      data.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} - ${money(s.price)}</option>`).join("");

    document.querySelectorAll("[data-service]").forEach((b) =>
      b.addEventListener("click", () => { $("service").value = b.dataset.service; }));
  }

  // Our Work: show uploaded photos when there are some; otherwise keep the fixed collage picture.
  async function loadGallery() {
    let data;
    try { data = await api("/api/gallery"); } catch (err) { console.error("Gallery error:", err); return; }
    if (!data || !data.length) return;
    const alt = (g) => esc(g.caption || "Bremoh Beauty Glow work");
    const grid = $("gallery-grid");
    grid.className = "gallery";
    grid.innerHTML = data.map((g) => `<img src="${esc(g.image_url)}" alt="${alt(g)}" loading="lazy">`).join("");
  }

  // Shop preview on the home page: a few products, with a button to the whole shop
  async function loadShopPreview() {
    let data;
    try { data = await api("/api/products"); } catch (err) { console.error("Shop preview error:", err); return; }
    if (!data || !data.length) return;
    $("shop-preview-grid").innerHTML = data.slice(0, 4).map((p) => `
      <a class="card" href="shop.html" style="color:inherit;text-decoration:none">
        <div class="img">${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy">` : "&#129524;"}</div>
        <div class="body">
          <h3>${esc(p.name)}</h3>
          <div class="meta"><span class="price">${money(p.price)}</span></div>
        </div>
      </a>`).join("");
    $("shop-preview").classList.remove("hidden");
  }

  // The booking as a WhatsApp message, so the salon gets the details straight away
  function bookingText(d) {
    const svc = $("service").selectedOptions[0];
    return [
      "Hello Bremoh Beauty Glow, I'd like to book an appointment:",
      `Service: ${svc && svc.value ? svc.text : "-"}`,
      `Date: ${d.date}`,
      `Time: ${d.time}`,
      `Name: ${d.name}`,
      `Phone: ${d.phone}`,
      d.notes ? `Notes: ${d.notes}` : null,
    ].filter(Boolean).join("\n");
  }

  function showWhatsApp(text, lead) {
    const msg = $("booking-msg");
    msg.innerHTML = "";
    const p = document.createElement("p");
    p.textContent = lead;
    const a = document.createElement("a");
    a.className = "btn";
    a.target = "_blank";
    a.rel = "noopener";
    a.href = `https://wa.me/${C.WHATSAPP}?text=${encodeURIComponent(text)}`;
    a.textContent = "Send details on WhatsApp";
    msg.append(p, a);
  }

  $("booking-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("booking-msg");
    const btn = e.target.querySelector("button");
    // Bots fill the hidden "website" field. Pretend it worked, but save nothing.
    if ($("hp") && $("hp").value) {
      e.target.reset();
      msg.className = "msg ok";
      msg.textContent = "Thank you! Your booking request was received.";
      return;
    }
    const d = {
      service_id: $("service").value,
      name: $("name").value.trim(),
      phone: $("phone").value.trim(),
      email: $("email").value.trim(),
      date: $("date").value,
      time: $("time").value,
      notes: $("notes").value.trim(),
    };
    const text = bookingText(d);
    msg.className = "msg";
    btn.disabled = true;

    let error = null;
    try {
      await api("/api/bookings", {
        customer_name: d.name,
        phone: d.phone,
        email: d.email,
        booking_date: d.date,
        booking_time: d.time,
        service_id: d.service_id,
        notes: d.notes,
        website: "" // honeypot, must stay empty
      });
    } catch (err) {
      error = err;
    }

    btn.disabled = false;
    if (error) {
      // Show a clear reason when the details are wrong; otherwise send the request on WhatsApp.
      console.error("Booking error:", error);
      msg.className = "msg err";
      const clientProblem = /valid|choose|enter|Invalid|today/i.test(error.message);
      if (clientProblem) {
        msg.textContent = error.message;
      } else {
        showWhatsApp(text, "Our booking system is busy right now. Tap below to send your request on WhatsApp.");
      }
    } else {
      msg.className = "msg ok";
      e.target.reset();
      showWhatsApp(text, "Thank you! Your request is saved. Tap below so we can confirm it quickly on WhatsApp.");
    }
  });

  loadServices();
  loadGallery();
  loadShopPreview();
})();
