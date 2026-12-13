(async () => {
  if (!SUPABASE_URL.startsWith("http")) return;
  const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {auth:{persistSession:false}});
  const q = s => document.querySelector(s);
  const form = q("#f");
  form.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form)), btn = form.querySelector("button");
    btn.disabled = true; q("#msg").textContent = "Sending…";
    const {error} = await db.from("bookings").insert({name:d.Name, phone:d.Phone, type:d["Booking for"], booking_date:d.Date, booking_time:d.Time, guests:+d.Guests, note:d.Note});
    btn.disabled = false;
    const text = "Booking request\n" + Object.entries(d).map(x => x.join(": ")).join("\n");
    const wa = `<a href="https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Send it on WhatsApp too</a>`;
    q("#msg").textContent = error ? "Could not save your request: " + error.message + ". " : "Request received. ";
    q("#msg").insertAdjacentHTML("beforeend", wa);
  };
  q("#book button").textContent = "Send booking request";

  const res = await Promise.all(["categories","menu_items","offers","business","gallery"].map(t => {
    let r = db.from(t).select("*");
    if (["menu_items","offers","gallery"].includes(t)) r = r.eq("active", true);
    return t === "business" ? r : r.order("sort").order("id");
  }));
  if (res.some(r => r.error) || !res[3].data[0]) return;
  const [cats, items, offers, [b], photos] = res.map(r => r.data);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const url = u => /^(https?:\/\/|\/images\/)/.test(u) ? esc(u) : "";
  const pic = u => url(u) ? `<img src="${url(u)}" alt="">` : "";

  show = name => {
    const cat = cats.find(c => c.name === name);
    q("#items").innerHTML = items.filter(i => cat && i.category_id === cat.id).map(i =>
      `<div class="card"><div><h3>${esc(i.name)}</h3><small>${esc(i.description)}</small></div>${pic(i.image_url)}<p class="price">${esc(i.price) || "Ask at counter"}</p></div>`).join("");
    [...q("#tabs").children].forEach(x => x.classList.toggle("on", x.textContent === name));
  };
  q("#tabs").replaceChildren(...cats.map(c => {
    const x = document.createElement("button");
    x.className = "btn"; x.textContent = c.name; x.onclick = () => show(c.name); return x;
  }));
  show(cats[0]?.name);
  q("#deals").innerHTML = offers.map(o => `<div class="card">${pic(o.image_url)}<h3>₹${esc(o.price)}</h3><p class="price">${esc(o.title)}</p></div>`).join("");
  q(".gal").innerHTML = photos.map(p => `<img src="${url(p.image_url)}" alt="${esc(p.caption)}">`).join("");
  const featured = items.filter(i => i.featured), star = q(".star").parentElement;
  star.hidden = !featured.length;
  star.innerHTML = featured.map(i => `<div class="star">${pic(i.image_url || "/images/tray.jpg")}<div><h2>${esc(i.name)}</h2><p>${esc(i.description)}</p><p><b>${esc(i.price)}</b></p></div></div>`).join("");

  const text = (s, v) => q(s).textContent = v;
  text(".hero h1", b.hero_title || b.name); text(".hero p", b.tagline);
  text("#menu h2", b.menu_heading); text("#menu small", b.menu_note);
  text("#offers h2", b.offers_heading); text("#offers small", b.offer_note);
  text("#photos h2", b.gallery_heading); text("#book h2", b.booking_heading);
  text("#book > p", b.booking_text); text("#visit h2", b.visit_heading); text("footer", b.footer_text);
  if (url(b.hero_image)) q(".hero img").src = b.hero_image;
  if (url(b.logo_url)) q("nav img").src = b.logo_url;
  q("nav img").alt = b.name;
  document.title = b.seo_title || b.name;
  const meta = q('meta[name="description"]') || document.head.appendChild(Object.assign(document.createElement("meta"), {name:"description"}));
  meta.content = b.seo_description;
  const notice = [b.closed ? b.closed_notice : "", b.announcement].filter(Boolean).join(" ");
  if (notice) q("nav").after(Object.assign(document.createElement("div"), {className:"notice", textContent:notice}));
  [...form.elements].forEach(el => el.disabled = b.closed);

  q(".info div:nth-child(1)").innerHTML = `<h3>Locate us</h3>${esc(b.address) || "Address to be added"}`;
  q(".info div:nth-child(2)").innerHTML = `<h3>Open hours</h3>${esc(b.hours) || "Timings to be added"}`;
  const link = (u, t) => url(u) ? `<a href="${url(u)}" target="_blank" rel="noopener">${t}</a>` : "";
  q("#visit p:nth-of-type(2)").innerHTML = [`Address: ${esc(b.address) || "to be added"}`,
    `Phone: ${esc(b.phone) || "to be added"}`, `Opening hours: ${esc(b.hours) || "to be added"}`,
    link(b.instagram, "Instagram"), link(b.facebook, "Facebook")].filter(Boolean).join("<br>");
  ["swiggy","zomato","maps"].forEach(k => { const a = q("#" + k); a.hidden = !url(b[k]); a.href = b[k]; });
  const n = b.whatsapp.replace(/\D/g, "");
  SITE.whatsapp = n.length === 10 ? "91" + n : n;
})();
