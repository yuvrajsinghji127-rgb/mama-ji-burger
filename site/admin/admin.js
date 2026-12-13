const $ = id => document.getElementById(id), say = t => $("msg").textContent = t;
if (!SUPABASE_URL.startsWith("http")) say("Add your Supabase details to config.js first.");
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
// field: [column, label, type]
const tail = [["sort","Display order","number"],["active","Show on website","checkbox"]];
const TABLES = {
  menu_items: ["Menu", [["category_id","Category","select"],["name","Name"],["description","Description"],["price","Price"],["image_url","Photo","image"],["featured","Featured on homepage","checkbox"],...tail]],
  categories: ["Categories", [["name","Name"],tail[0]]],
  offers: ["Offers", [["title","What is included"],["price","Price in rupees (number only)"],["image_url","Offer image","image"],["starts_on","Valid from","date"],["ends_on","Valid until","date"],...tail]],
  gallery: ["Gallery", [["image_url","Photo","image"],["caption","Caption"],...tail]],
  business: ["Business and website", "name address phone whatsapp hours maps instagram facebook swiggy zomato logo_url:image hero_title tagline hero_image:image menu_heading menu_note offers_heading offer_note gallery_heading booking_heading booking_text visit_heading footer_text seo_title seo_description announcement closed:checkbox closed_notice".split(" ").map(x => { const [k,t] = x.split(":"); return [k, ({tagline:"Hero subtitle",hours:"Opening hours",maps:"Google Maps link",closed:"Temporarily closed"})[k] || k.replace(/_url$/,"").replace(/_/g," "), t]; })],
  bookings: ["Bookings", [["status","Status",["new","confirmed","completed","cancelled"]],["owner_notes","Your notes"],["name","Name"],["phone","Phone"],["type","Booking for"],["booking_date","Date","date"],["booking_time","Time","time"],["guests","Guests","number"],["note","Customer note"]]]
};
let current = "menu_items", cats = [];

async function start() {
  const {data:{session}} = await db.auth.getSession();
  if (session) {
    const {data} = await db.rpc("is_owner");
    if (data !== true) { await db.auth.signOut(); say("This account is not the owner."); return; }
  }
  $("login").hidden = !!session; $("app").hidden = !session;
  if (session) render();
}
$("login").onsubmit = async e => {
  e.preventDefault(); say("Logging in…");
  const {error} = await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));
  if (error) return say(error.message);
  say(""); e.target.reset(); start();
};

function button(text, fn, cls = "") {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = text; b.className = cls; b.onclick = fn; return b;
}
$("tabs").append(...Object.entries(TABLES).map(([k,[t]]) => button(t, () => { current = k; say(""); render(); })),
  button("Log out", async () => { await db.auth.signOut(); location.reload(); }, "alt"));

async function render() {
  const table = current;
  cats = (await db.from("categories").select("*").order("sort")).data || [];
  let q = db.from(table).select("*");
  if (table === "bookings") q = q.order("created_at", {ascending:false});
  else if (table === "menu_items") q = q.order("category_id").order("sort").order("id");
  else if (table !== "business") q = q.order("sort").order("id");
  const {data, error} = await q;
  if (error) return say(error.message);
  if (table !== current) return;
  const rows = ["business","bookings"].includes(table) ? data : [null, ...data];
  $("list").replaceChildren(...rows.map(r => card(table, r, data)));
  if (!rows.length) $("list").textContent = "No booking requests yet.";
}

function card(table, row, all) {
  const form = document.createElement("form"), fields = TABLES[table][1];
  if (!row) form.append(Object.assign(document.createElement("h3"), {textContent: "Add new"}));
  for (const [key, label, type = "text"] of fields) {
    const wrap = document.createElement("label"), el = document.createElement(type === "select" || Array.isArray(type) ? "select" : "input");
    wrap.textContent = label; el.name = key;
    const v = row ? row[key] : key === "active" ? true : key === "sort" ? 0 : "";
    if (Array.isArray(type)) { el.append(...type.map(o => new Option(o))); el.value = v; }
    else if (type === "select") { el.append(...cats.map(c => new Option(c.name, c.id))); if (row) el.value = v; }
    else if (type === "image") {
      el.type = "file"; el.accept = "image/jpeg,image/png,image/webp";
      if (v) wrap.append(Object.assign(document.createElement("img"), {src: v, alt: ""}));
      el.required = !row && table === "gallery";
    } else {
      el.type = type;
      if (type === "checkbox") el.checked = !!v; else el.value = v;
      el.required = ["name","title"].includes(key) || (table === "offers" && key === "price");
    }
    wrap.append(el); form.append(wrap);
  }
  form.append(Object.assign(document.createElement("button"), {textContent: row ? "Save" : "Add"}));
  if (row && table === "bookings") form.prepend(Object.assign(document.createElement("p"), {textContent: "Received " + new Date(row.created_at).toLocaleString("en-IN")}));
  if (row && !["business","bookings"].includes(table)) form.append(button("Move up", () => move(table, row, all, -1), "alt"), button("Move down", () => move(table, row, all, 1), "alt"));
  if (row && table !== "business") form.append(button("Delete", () => remove(table, row), "alt"));
  form.onsubmit = e => { e.preventDefault(); save(table, row, form); };
  return form;
}

async function move(table, row, all, step) {
  const group = all.filter(r => table !== "menu_items" || r.category_id === row.category_id);
  const i = group.findIndex(r => r.id === row.id), j = i + step;
  if (j < 0 || j >= group.length) return;
  [group[i], group[j]] = [group[j], group[i]];
  const done = await Promise.all(group.map((r, n) => db.from(table).update({sort: n + 1}).eq("id", r.id)));
  say(done.find(d => d.error)?.error.message || "Order saved."); render();
}

// delete an old uploaded photo from storage (built-in /images files are left alone)
async function dropPhoto(u) {
  const path = (u || "").split("/object/public/photos/")[1];
  if (path) await db.storage.from("photos").remove([path]);
}

async function save(table, row, form) {
  say("Saving…");
  const values = {};
  for (const [key,, type = "text"] of TABLES[table][1]) {
    const el = form.elements[key];
    if (type === "checkbox") values[key] = el.checked;
    else if (type === "number" || type === "select") values[key] = Number(el.value);
    else if (type === "image") {
      const file = el.files[0];
      if (!file) continue;
      const path = crypto.randomUUID() + "." + file.type.split("/")[1];
      const {error} = await db.storage.from("photos").upload(path, file);
      if (error) return say(error.message);
      values[key] = db.storage.from("photos").getPublicUrl(path).data.publicUrl;
    } else values[key] = type === "date" && !el.value ? null : el.value.trim();
  }
  const q = row ? db.from(table).update(values).eq("id", row.id) : db.from(table).insert(values);
  const {data, error} = await q.select();
  if (error || !data.length) return say(error ? error.message : "Not saved. Log in again.");
  if (row && values.image_url) await dropPhoto(row.image_url);
  say("Saved."); render();
}

async function remove(table, row) {
  if (!confirm("Delete this permanently?")) return;
  const {data, error} = await db.from(table).delete().eq("id", row.id).select();
  if (error) return say(table === "categories" ? "Move or delete the items in this category first." : error.message);
  if (!data.length) return say("Not deleted. Log in again.");
  await dropPhoto(row.image_url); say("Deleted."); render();
}
start();
