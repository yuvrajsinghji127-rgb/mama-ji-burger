
// EDIT HERE: your details and offers
const SITE={whatsapp:"",swiggy:"https://www.swiggy.com",zomato:"https://www.zomato.com",maps:"https://www.google.com/maps/search/?api=1&query=Mama+Ji+Burger"};
const OFFERS=[[169,"Pizza, cheese fries and American cold coffee"],[169,"Pizza, burger, cold drink and fries"],[169,"Cheese burger, cheese fries and Brownie Delight shake"],[189,"Pizza, sandwich, cold coffee and fries"],[199,"Pizza, 2 burgers, fries and 2 ice teas"],[219,"Pizza, burger, fries, cold coffee and white sauce pasta"]];
const MENU={Burgers:[["Aloo Tikki","₹50–70"],["Chilli Garlic","₹50–70"],["Supreme","₹50–70"],["Veggie","₹70–100"],["Cheese","₹70–100"],["Ultimate Paneer","₹80–129"],["Mama Ji Wala","₹100–140"]],
Pizza:[["Capsicum","₹109"],["Veg Paradise","₹159"],["Veg Chef Wonder","₹159"],["Supreme Veg","₹199"]],
"Fries and momos":[["Classic, peri-peri, cheese or tandoori fries","₹70–130"],["Paneer Exotic Kurkure Momos, 8 pcs","₹209"]],
"Sandwich and pasta":[["Grilled sandwich","₹80–150"],["White sauce pasta","₹80–150"]],
Drinks:[["American Cold Coffee",""],["Brownie Delight Shake",""],["Ice tea",""]]};
const $=i=>document.getElementById(i),card=(t,p)=>`<div class="card"><h3>${t}</h3><p class="price">${p||"Ask at counter"}</p></div>`;
function show(k){$("items").innerHTML=MENU[k].map(x=>card(x[0],x[1])).join("");[...$("tabs").children].forEach(b=>b.classList.toggle("on",b.textContent==k))}
Object.keys(MENU).forEach(k=>{const b=document.createElement("button");b.className="btn";b.textContent=k;b.onclick=()=>show(k);$("tabs").append(b)});show("Burgers");
$("deals").innerHTML=OFFERS.map(o=>card("₹"+o[0],o[1])).join("");
["swiggy","zomato","maps"].forEach(k=>Object.assign($(k),{href:SITE[k],target:"_blank",rel:"noopener"}));
$("f").onsubmit=e=>{e.preventDefault();const text="Booking request for Mama Ji Burger\n"+[...new FormData(e.target)].map(x=>x.join(": ")).join("\n");const u="https://wa.me/"+SITE.whatsapp+"?text="+encodeURIComponent(text);window.open(u,"_blank");$("msg").innerHTML=`<a href="${u}" target="_blank" rel="noopener">WhatsApp didn’t open? Tap here</a>`};
