// Input checks shared by the public booking and order endpoints.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function clean(v, max) {
  return String(v == null ? "" : v).trim().slice(0, max);
}

function isUuid(v) {
  return typeof v === "string" && UUID.test(v);
}

function isPhone(v) {
  return /^[+0-9 ()-]{7,20}$/.test(v);
}

function isEmail(v) {
  return v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

module.exports = { clean, isUuid, isPhone, isEmail };
