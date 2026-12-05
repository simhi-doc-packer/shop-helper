const STORES=[
 {id:"amazon",n:"Amazon",c:"#ff9900",l:"A",
  url:(q,f)=>"https://www.amazon.com/s?k="+q+"&s=price-asc-rank",
  sup:{price:1,rating:1,ship:0}},
 {id:"ali",n:"AliExpress",c:"#e62e04",l:"Ali",
  url:(q,f)=>"https://www.aliexpress.com/wholesale?SearchText="+q+"&SortType=price_asc"+(f.ship?"&isFreeShip=y":""),
  sup:{price:1,rating:0,ship:1}},
 {id:"temu",n:"Temu",c:"#fb7701",l:"T",
  url:(q)=>"https://www.temu.com/search_result.html?search_key="+q,
  sup:{price:0,rating:0,ship:0}},
 {id:"shein",n:"Shein",c:"#111",l:"S",
  url:(q)=>"https://il.shein.com/pdsearch/"+q+"/",
  sup:{price:0,rating:0,ship:0}},
 {id:"next",n:"Next",c:"#6b6b6b",l:"N",
  url:(q)=>"https://www.next.co.il/en/search?w="+q,
  sup:{price:0,rating:0,ship:0}}
];
const FILTERS=[["rating","דירוג 4+ בלבד"],["ship","משלוח חינם"]];
const st=JSON.parse(localStorage.getItem("shopst2")||"null")||{f:{},s:{amazon:1,ali:1,temu:1,shein:1,next:1}};
const $=id=>document.getElementById(id);
st.f.price=1;
function save(){localStorage.setItem("shopst2",JSON.stringify(st))}
function pills(box,items,obj){
 box.innerHTML="";
 items.forEach(([id,n])=>{const l=document.createElement("label");l.className="pill"+(obj[id]?" on":"");
  l.innerHTML='<input type="checkbox"'+(obj[id]?" checked":"")+'>'+n;
  l.querySelector("input").onchange=e=>{obj[id]=e.target.checked?1:0;l.classList.toggle("on",e.target.checked);save();if($("q").value.trim())run()};
  box.appendChild(l)});
}
pills($("filters"),FILTERS,st.f);
pills($("stores"),STORES.map(s=>[s.id,s.n]),st.s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function stars(r){if(r==null)return"";const k=Math.round(r);return "★".repeat(k)+"☆".repeat(5-k)+" "+Number(r).toFixed(1)}
function card(it){
 const s=STORES.find(x=>x.id===it.store)||{n:it.store,c:"#444"};
 const ship=it.shipping==null?"משלוח: לא ידוע":(it.shipping===0?"משלוח חינם":"משלוח "+it.currency+it.shipping);
 return '<a class="card" href="'+esc(it.url)+'"><img loading="lazy" src="'+esc(it.image||"")+'" alt=""><div class="b"><span class="tag" style="background:'+s.c+'">'+s.n+'</span><div class="t">'+esc(it.title)+'</div><div class="p">'+esc(it.currency||"")+esc(it.price)+'</div><div class="s">'+ship+'</div><div class="st">'+(it.rating!=null?stars(it.rating):"")+'</div></div></a>';
}
async function run(){
 const raw=$("q").value.trim();if(!raw)return;
 const q=encodeURIComponent(raw);const sel=STORES.filter(s=>st.s[s.id]);
 const out=$("res");
 if(!sel.length){out.innerHTML='<div class="empty">בחר לפחות חנות אחת</div>';return}
 if(window.SHOP_API){
  out.innerHTML='<div class="empty">מחפש...</div>';
  try{
   const r=await fetch(window.SHOP_API+"/search?q="+q+"&stores="+sel.map(s=>s.id).join(","));
   const d=await r.json();let items=d.items||[];
   if(st.f.ship)items=items.filter(i=>i.shipping===0);
   if(st.f.rating)items=items.filter(i=>i.rating!=null&&i.rating>=4);
   items=items.filter(i=>typeof i.price==="number");
   items.sort((a,b)=>a.price-b.price);
   const miss=(d.unavailable||[]).map(id=>STORES.find(s=>s.id===id)).filter(Boolean);
   let h="";
   const have=sel.filter(s=>items.some(i=>i.store===s.id));
   h+=have.map(s=>summary(s,items.filter(i=>i.store===s.id),q)).join("");
   h+=items.length?'<div class="lbl" style="margin:6px 2px">כל המוצרים, מהזול ליקר</div><div class="grid">'+items.map(card).join("")+'</div>':'<div class="empty">לא נמצאו מוצרים</div>';
   if(miss.length)h+='<div class="note" style="margin-top:10px">אין נתונים חיים מ: '+miss.map(s=>s.n).join(", ")+'. אפשר לחפש שם ישירות:</div>'+miss.map(links(q)).join("");
   out.innerHTML=h;return;
  }catch(e){}
 }
 out.innerHTML='<div class="note">אתר סטטי לא יכול למשוך מחירים חיים מהחנויות (הן חוסמות את זה). לכן כל כפתור פותח את החיפוש שלך ישירות בחנות, עם המיון והסינון שהחנות תומכת בו. אם האפליקציה של החנות מותקנת, לרוב היא תיפתח.</div>'+sel.map(links(q)).join("");
}
function summary(s,its,q){
 const ps=its.map(i=>i.price),cur=its[0].currency||"";
 const rs=its.filter(i=>i.rating!=null).map(i=>i.rating);
 const avg=rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:null;
 const rng=Math.min(...ps)===Math.max(...ps)?cur+Math.min(...ps):cur+Math.min(...ps)+" - "+cur+Math.max(...ps);
 return '<a class="store" href="'+esc(its[0].url)+'"><div class="dot" style="background:'+s.c+'">'+s.l+'</div><div><div class="n">'+s.n+' ('+its.length+' מוצרים)</div><div class="d">טווח מחירים: <b>'+rng+'</b></div><div class="st" style="text-align:right">'+(avg!=null?stars(avg)+" (ממוצע מהאתר)":"אין דירוג באתר")+'</div><div class="d">לחיצה: המוצר הזול ביותר</div></div><div class="go">›</div></a>';
}
function links(q){const f=st.f;return s=>{
 const on=[];const off=[];
 [["price","מיון לפי מחיר"],["rating","סינון דירוג"],["ship","משלוח חינם"]].forEach(([k,n])=>{if(f[k])(s.sup[k]?on:off).push(n)});
 const d="טווח מחירים ודירוג: מופיעים רק עם נתונים חיים · "+((on.length?"מופעל: "+on.join(", "):"")+(off.length?(on.length?" · ":"")+"לא נתמך בקישור: "+off.join(", "):"")||"חיפוש ישיר");
 return '<a class="store" href="'+s.url(q,f)+'"><div class="dot" style="background:'+s.c+'">'+s.l+'</div><div><div class="n">חפש ב-'+s.n+'</div><div class="d">'+d+'</div></div><div class="go">›</div></a>'}}
$("f").onsubmit=e=>{e.preventDefault();$("q").blur();run()};
