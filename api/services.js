const { db, send, fail } = require("./_lib");

module.exports = async function handler(req, res) {
  try {
    if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
    const rows = await db()`select id, name, description, price, duration_minutes, image_url
      from services where active = true order by name`;
    return send(res, 200, rows, {"Cache-Control": "public, s-maxage=60, stale-while-revalidate=300"});
  } catch (err) {
    return fail(res, err);
  }
};
