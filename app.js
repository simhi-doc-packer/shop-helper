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
let RATE=null,RATEINFO="";
async function loadRate(){
 try{const c=JSON.parse(localStorage.getItem("ilsrate")||"null");if(c&&Date.now()-c.t<6*3600e3){RATE=c.r;RATEINFO=c.i;return}}catch(e){}
 try{const r=await fetch("https://open.er-api.com/v6/latest/USD");const d=await r.json();if(d.rates&&d.rates.ILS){RATE=d.rates.ILS;RATEINFO="open.er-api.com";}}catch(e){}
 if(!RATE)try{const r=await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=ILS");const d=await r.json();RATE=d.rates.ILS;RATEINFO="frankfurter.dev (ECB)"}catch(e){}
 if(RATE)localStorage.setItem("ilsrate",JSON.stringify({t:Date.now(),r:RATE,i:RATEINFO}));
}
const toILS=it=>{const c=it.currency||"$";if(c==="₪")return {p:it.price,s:it.shipping,ils:true,real:true};if(c==="$"&&RATE)return {p:it.price*RATE,s:it.shipping==null?null:it.shipping*RATE,ils:true,real:false};return {p:it.price,s:it.shipping,ils:false}};
const num=n=>{const r=Math.round(n*10)/10;return Number.isInteger(r)?String(r):r.toFixed(1)};
const money=(n,ils,c)=>ils?num(n)+" ₪":(c||"")+num(n);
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
 const v=toILS(it),c=it.currency;
 const approx=(v.ils&&!v.real)?"≈ ":"";
 let ship;
 if(v.s==null){ship="משלוח לא ידוע"}
 else if(v.s===0){ship="משלוח חינם"}
 else{ship="+ "+money(v.s,v.ils,c)+" משלוח"}
 return '<a class="card" href="'+esc(it.url)+'" style="position:relative"><img loading="lazy" src="'+esc(it.image||"")+'" alt=""><span class="tag" style="background:'+s.c+';position:absolute;top:6px;right:6px;margin:0;opacity:.92">'+s.n+'</span><div class="b" style="text-align:center"><div class="p">'+approx+money(v.p,v.ils,c)+'</div><div class="s">'+ship+'</div><div class="st" style="text-align:center">'+(it.rating!=null?stars(it.rating):"אין דירוג")+'</div></div></a>';
}
async function run(){
 const raw=$("q").value.trim();if(!raw)return;
 const q=encodeURIComponent(raw);const sel=STORES.filter(s=>st.s[s.id]);
 const out=$("res");
 if(!sel.length){out.innerHTML='<div class="empty">בחר לפחות חנות אחת</div>';return}
 if(window.SHOP_API){
  out.innerHTML='<div class="empty">מחפש...</div>';
  try{
   const u=window.SHOP_API+"/search?q="+q+"&stores="+sel.map(s=>s.id).join(",");
   let d=await (await fetch(u)).json();
   if((d.unavailable||[]).length){await new Promise(r=>setTimeout(r,1200));try{const d2=await (await fetch(u)).json();if((d2.items||[]).length>(d.items||[]).length)d={items:d2.items,unavailable:(d.unavailable||[]).filter(x=>(d2.unavailable||[]).includes(x))};}catch(e){}}
   let items=d.items||[];
   if(st.f.ship)items=items.filter(i=>i.shipping===0);
   if(st.f.rating)items=items.filter(i=>i.rating!=null&&i.rating>=4);
   items=items.filter(i=>typeof i.price==="number");
   await loadRate();const key=i=>{const v=toILS(i);return v.p+(v.s||0)};items.sort((a,b)=>key(a)-key(b));
   const miss=(d.unavailable||[]).map(id=>STORES.find(s=>s.id===id)).filter(Boolean);
   let h="";
   const have=sel.filter(s=>items.some(i=>i.store===s.id));
   h+=have.map(s=>summary(s,items.filter(i=>i.store===s.id),q)).join("");
   h+=items.length?'<div class="lbl" style="margin:6px 2px">כל המוצרים, מהזול ליקר (כולל משלוח כשהוא ידוע)</div><div class="grid">'+items.map(card).join("")+'</div>':'<div class="empty">לא נמצאו מוצרים</div>';
   if(RATE&&items.some(i=>(i.currency||"$")==="$"))h+='<div class="lbl" style="margin-top:10px">מחירים בשקלים בקירוב, המרה מדולר לפי שער '+RATE.toFixed(3)+' (מקור: '+RATEINFO+'). המחיר בחנות עשוי להיות שונה.</div>';
   if(miss.length)h+='<div class="note" style="margin-top:10px">אין נתונים חיים מ: '+miss.map(s=>s.n).join(", ")+'. אפשר לחפש שם ישירות:</div>'+miss.map(links(q)).join("");
   out.innerHTML=h;return;
  }catch(e){}
 }
 out.innerHTML='<div class="note">אתר סטטי לא יכול למשוך מחירים חיים מהחנויות (הן חוסמות את זה). לכן כל כפתור פותח את החיפוש שלך ישירות בחנות, עם המיון והסינון שהחנות תומכת בו. אם האפליקציה של החנות מותקנת, לרוב היא תיפתח.</div>'+sel.map(links(q)).join("");
}
function summary(s,its,q){
 const vs=its.map(toILS),ps=vs.map(v=>v.p),cur=vs[0].ils?"":(its[0].currency||"");const sfx=vs[0].ils?" ₪":"";
 const rs=its.filter(i=>i.rating!=null).map(i=>i.rating);
 const avg=rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:null;
 const rng=(Math.min(...ps)===Math.max(...ps)?cur+num(Math.min(...ps))+sfx:cur+num(Math.min(...ps))+" - "+cur+num(Math.max(...ps))+sfx);
 return '<a class="store" href="'+esc(its[0].url)+'"><div class="dot" style="background:'+s.c+'">'+s.l+'</div><div><div class="n">'+s.n+' ('+its.length+' מוצרים)</div><div class="d">טווח מחירים: <b>'+(vs[0].ils&&!vs[0].real?"≈ ":"")+rng+'</b></div><div class="st" style="text-align:right">'+(avg!=null?stars(avg)+" (ממוצע מהאתר)":"אין דירוג באתר")+'</div><div class="d">לחיצה: המוצר הזול ביותר</div></div><div class="go">›</div></a>';
}
function links(q){const f=st.f;return s=>{
 const on=[];const off=[];
 [["price","מיון לפי מחיר"],["rating","סינון דירוג"],["ship","משלוח חינם"]].forEach(([k,n])=>{if(f[k])(s.sup[k]?on:off).push(n)});
 const d="טווח מחירים ודירוג: מופיעים רק עם נתונים חיים · "+((on.length?"מופעל: "+on.join(", "):"")+(off.length?(on.length?" · ":"")+"לא נתמך בקישור: "+off.join(", "):"")||"חיפוש ישיר");
 return '<a class="store" href="'+s.url(q,f)+'"><div class="dot" style="background:'+s.c+'">'+s.l+'</div><div><div class="n">חפש ב-'+s.n+'</div><div class="d">'+d+'</div></div><div class="go">›</div></a>'}}
$("f").onsubmit=e=>{e.preventDefault();$("q").blur();run()};
