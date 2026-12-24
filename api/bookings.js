const { db, send, fail } = require("./_lib");
const { clean, isUuid, isPhone, isEmail } = require("./validate");

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
    const b = req.body || {};
    // Honeypot: real visitors leave this blank; bots tend to fill it in.
    if (clean(b.website, 100)) return send(res, 200, { ok: true });

    const name = clean(b.customer_name, 80);
    const phone = clean(b.phone, 20);
    const email = clean(b.email, 120);
    const date = clean(b.booking_date, 10);
    const time = clean(b.booking_time, 5);
    const notes = clean(b.notes, 500);
    const serviceId = clean(b.service_id, 36);

    if (name.length < 2) return send(res, 400, { error: "Please enter your name." });
    if (!isPhone(phone)) return send(res, 400, { error: "Please enter a valid phone number." });
    if (!isEmail(email)) return send(res, 400, { error: "Please enter a valid email address." });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)))
      return send(res, 400, { error: "Please choose a valid date." });
    if (date < new Date().toISOString().slice(0, 10))
      return send(res, 400, { error: "Please choose today or a later date." });
    if (!/^\d{2}:\d{2}$/.test(time)) return send(res, 400, { error: "Please choose a time." });
    if (serviceId && !isUuid(serviceId)) return send(res, 400, { error: "Invalid service." });

    const rows = await db()`insert into bookings
        (service_id, customer_name, phone, email, booking_date, booking_time, notes)
      values (${serviceId || null}, ${name}, ${phone}, ${email || null}, ${date}, ${time}, ${notes || null})
      returning id`;
    return send(res, 201, { ok: true, id: rows[0].id });
  } catch (err) {
    return fail(res, err);
  }
};
