const { db, send, fail } = require("./_lib");
const { clean, isUuid, isPhone, isEmail } = require("./validate");

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
    const b = req.body || {};
    if (clean(b.website, 100)) return send(res, 200, { ok: true });

    const name = clean(b.customer_name, 80);
    const phone = clean(b.phone, 20);
    const email = clean(b.email, 120);
    const address = clean(b.address, 300);
    if (name.length < 2) return send(res, 400, { error: "Please enter your name." });
    if (!isPhone(phone)) return send(res, 400, { error: "Please enter a valid phone number." });
    if (!isEmail(email)) return send(res, 400, { error: "Please enter a valid email address." });
    if (address.length < 3) return send(res, 400, { error: "Please enter a delivery address." });

    // Only product IDs and quantities are sent; prices are read from the database.
    const items = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
    if (!items.length) return send(res, 400, { error: "Your cart is empty." });
    const clean_items = items.map((it) => ({ id: clean(it && it.id, 36), qty: Number(it && it.qty) }));
    if (clean_items.some((it) => !isUuid(it.id) || !Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20))
      return send(res, 400, { error: "Some items in your cart are invalid." });

    const rows = await db()`select place_order(${name}, ${phone}, ${email || null}, ${address},
      ${JSON.stringify(clean_items)}::jsonb) as id`;
    return send(res, 201, { ok: true, id: rows[0].id });
  } catch (err) {
    // Stock and product errors raised by the database are shown to the customer.
    const msg = String((err && err.message) || "");
    if (/Not enough stock|Product unavailable|Cart is empty|Invalid quantity|Invalid customer/.test(msg)) {
      return send(res, 400, { error: msg.replace(/^.*?(Not enough|Product unavailable|Cart is empty|Invalid quantity|Invalid customer)/, "$1").split("\n")[0] });
    }
    return fail(res, err);
  }
};
