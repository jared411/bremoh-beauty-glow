// Admin API: lists, adds, edits, deletes and status changes. Every call needs the admin cookie.
const crypto = require("crypto");
const { put } = require("@vercel/blob");
const { db, isAdmin, send, fail } = require("./_lib");
const { clean, isUuid } = require("./validate");

const BOOKING_STATUS = ["pending", "confirmed", "completed", "cancelled"];
const ORDER_STATUS = ["new", "confirmed", "delivered", "cancelled"];

function bad(msg) { return Object.assign(new Error(msg), { status: 400 }); }

function imageOk(v) {
  return v === "" || /^assets\/[\w\/.-]+\.(jpe?g|png|webp)$/i.test(v) || /^https:\/\/\S+$/i.test(v);
}

function serviceInput(b) {
  const name = clean(b.name, 80);
  const price = Number(b.price);
  const duration = Number(b.duration_minutes);
  const image = clean(b.image_url, 500);
  if (name.length < 2) throw bad("Please enter a service name.");
  if (!Number.isFinite(price) || price < 0 || price > 1000000) throw bad("Please enter a valid price.");
  if (!Number.isInteger(duration) || duration < 5 || duration > 600) throw bad("Duration must be between 5 and 600 minutes.");
  if (!imageOk(image)) throw bad("That photo link is not valid.");
  return { name, description: clean(b.description, 500) || null, price, duration, image: image || null, active: b.active !== false };
}

function productInput(b) {
  const name = clean(b.name, 80);
  const price = Number(b.price);
  const stock = Number(b.stock);
  const image = clean(b.image_url, 500);
  if (name.length < 2) throw bad("Please enter a product name.");
  if (!Number.isFinite(price) || price < 0 || price > 1000000) throw bad("Please enter a valid price.");
  if (!Number.isInteger(stock) || stock < 0 || stock > 10000) throw bad("Stock must be a whole number from 0 to 10000.");
  if (!imageOk(image)) throw bad("That photo link is not valid.");
  return { name, description: clean(b.description, 500) || null, price, stock, image: image || null, active: b.active !== false };
}

function galleryInput(b) {
  const image = clean(b.image_url, 500);
  if (!image || !imageOk(image)) throw bad("Please add a photo first.");
  return { image, caption: clean(b.caption, 120) || null };
}

// Photos arrive as base64 JPEG/PNG/WebP data, saved to the repo in assets/uploads.
async function upload(res, b) {
  const data = String(b.data || "");
  if (!data || !/^[A-Za-z0-9+/=]+$/.test(data) || data.length > 6000000) {
    throw bad("Photo is too large. Try a smaller photo.");
  }
  let ext = null;
  if (data.startsWith("/9j/")) ext = "jpg";
  else if (data.startsWith("iVBOR")) ext = "png";
  else if (data.startsWith("UklGR")) ext = "webp";
  if (!ext) throw bad("Please upload a JPG, PNG or WebP photo.");
  const name = `${Date.now()}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
  // Saved to Vercel Blob (public). Shows on the site straight away, no rebuild.
  const type = ext === "jpg" ? "image/jpeg" : ext === "png" ? "image/png" : "image/webp";
  const blob = await put(`photos/${name}`, Buffer.from(data, "base64"), { access: "public", contentType: type });
  return send(res, 201, { path: blob.url });
}

module.exports = async function handler(req, res) {
  try {
    if (!isAdmin(req)) return send(res, 401, { error: "Not signed in" });
    const type = String(req.query.type || "");
    const id = String(req.query.id || "");
    if (id && !isUuid(id)) throw bad("Invalid id.");
    const b = req.body || {};
    const sql = db();

    if (type === "upload" && req.method === "POST") return await upload(res, b);

    if (req.method === "GET") {
      if (type === "services") return send(res, 200, await sql`select * from services order by name`);
      if (type === "products") return send(res, 200, await sql`select * from products order by name`);
      if (type === "gallery") return send(res, 200, await sql`select * from gallery order by created_at desc, id`);
      if (type === "bookings") {
        const st = String(req.query.status || "");
        if (st && !BOOKING_STATUS.includes(st)) throw bad("Invalid status.");
        return send(res, 200, await sql`select bk.*, s.name as service_name from bookings bk
          left join services s on s.id = bk.service_id
          where (${st} = '' or bk.status = ${st})
          order by bk.booking_date desc, bk.booking_time desc limit 300`);
      }
      if (type === "orders") {
        const st = String(req.query.status || "");
        if (st && !ORDER_STATUS.includes(st)) throw bad("Invalid status.");
        return send(res, 200, await sql`select * from orders
          where (${st} = '' or status = ${st})
          order by created_at desc limit 300`);
      }
      throw bad("Unknown list.");
    }

    if (req.method === "POST") {
      if (type === "services") {
        const v = serviceInput(b);
        const r = await sql`insert into services (name, description, price, duration_minutes, image_url, active)
          values (${v.name}, ${v.description}, ${v.price}, ${v.duration}, ${v.image}, ${v.active}) returning *`;
        return send(res, 201, r[0]);
      }
      if (type === "products") {
        const v = productInput(b);
        const r = await sql`insert into products (name, description, price, stock, image_url, active)
          values (${v.name}, ${v.description}, ${v.price}, ${v.stock}, ${v.image}, ${v.active}) returning *`;
        return send(res, 201, r[0]);
      }
      if (type === "gallery") {
        const v = galleryInput(b);
        const r = await sql`insert into gallery (image_url, caption) values (${v.image}, ${v.caption}) returning *`;
        return send(res, 201, r[0]);
      }
    }

    if (req.method === "PUT" && id) {
      if (type === "services") {
        const v = serviceInput(b);
        const r = await sql`update services set name = ${v.name}, description = ${v.description},
          price = ${v.price}, duration_minutes = ${v.duration}, image_url = ${v.image}, active = ${v.active}
          where id = ${id} returning *`;
        if (!r.length) throw Object.assign(new Error("Not found"), { status: 404 });
        return send(res, 200, r[0]);
      }
      if (type === "products") {
        const v = productInput(b);
        const r = await sql`update products set name = ${v.name}, description = ${v.description},
          price = ${v.price}, stock = ${v.stock}, image_url = ${v.image}, active = ${v.active}
          where id = ${id} returning *`;
        if (!r.length) throw Object.assign(new Error("Not found"), { status: 404 });
        return send(res, 200, r[0]);
      }
    }

    if (req.method === "DELETE" && id) {
      if (type === "services") return send(res, 200, { ok: (await sql`delete from services where id = ${id} returning id`).length > 0 });
      if (type === "products") return send(res, 200, { ok: (await sql`delete from products where id = ${id} returning id`).length > 0 });
      if (type === "gallery") return send(res, 200, { ok: (await sql`delete from gallery where id = ${id} returning id`).length > 0 });
    }

    if (req.method === "PATCH" && id) {
      const st = clean(b.status, 20);
      if (type === "bookings") {
        if (!BOOKING_STATUS.includes(st)) throw bad("Invalid status.");
        return send(res, 200, { ok: (await sql`update bookings set status = ${st} where id = ${id} returning id`).length > 0 });
      }
      if (type === "orders") {
        if (!ORDER_STATUS.includes(st)) throw bad("Invalid status.");
        return send(res, 200, { ok: (await sql`update orders set status = ${st} where id = ${id} returning id`).length > 0 });
      }
    }

    return send(res, 404, { error: "Not found" });
  } catch (err) {
    return fail(res, err);
  }
};
