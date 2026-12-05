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
const I18N={
 he:{dir:"rtl",title:"חיפוש קניות",ph:"חפש מוצר (בכל שפה)",go:"חפש",sort:"מיון",filter:"סינון",stores:"חנויות",recent:"חיפושים אחרונים:",clear:"נקה",
  sorts:["מהזול ליקר","מהיקר לזול","דירוג גבוה"],filters:["דירוג 4+ בלבד","משלוח חינם"],
  searching:"מחפש בכל החנויות...",empty:"הקלד מוצר ולחץ חפש",none:"לא נמצאו מוצרים",pick:"בחר לפחות חנות אחת",
  shipNo:"משלוח לא ידוע",shipFree:"משלוח חינם",shipPlus:"משלוח",noRate:"אין דירוג",
  oneList:"כל החנויות ברשימה אחת · מיון: ",
  fxt:"מחירים בשקלים בקירוב, המרה מדולר לפי שער ",fxg:", ליש״ט לפי ",fxt2:" (מקור: ",fxt3:"). המחיר בחנות עשוי להיות שונה.",
  missT:"אין נתונים חיים מ-",missM:" (החנות חוסמת שליפה או לא מחזירה נתונים כרגע). האריחים שלהן ברשימה פותחים את החיפוש ישירות בחנות.",
  lt1:"אין נתונים חיים כרגע",lt2:"לחיצה פותחת את החיפוש בחנות",ltSearch:"חפש ב-",
  sumRange:"טווח מחירים: ",sumAvg:" (ממוצע מהאתר)",sumNoRate:"אין דירוג באתר",sumGo:"לחיצה: המוצר הזול ביותר",sumItems:" מוצרים",
  noApi:"שרת הנתונים לא זמין כרגע. כל כפתור פותח את החיפוש שלך ישירות בחנות, עם המיון והסינון שהחנות תומכת בו. אם האפליקציה של החנות מותקנת, לרוב היא תיפתח.",
  lnkD1:"טווח מחירים ודירוג: מופיעים רק עם נתונים חיים · ",lnkOn:"מופעל: ",lnkOff:"לא נתמך בקישור: ",lnkSort:["מיון לפי מחיר","סינון דירוג","משלוח חינם"],lnkDirect:"חיפוש ישיר",
  setT:"הגדרות",setLang:"שפה",setCur:"מטבע",setSort:"מיון ברירת מחדש",setClear:"נקה היסטוריית חיפושים",langs:["עברית","English"],curs:["₪ שקל","$ דולר"]},
 en:{dir:"ltr",title:"Shopping Search",ph:"Search any product",go:"Search",sort:"Sort",filter:"Filter",stores:"Stores",recent:"Recent searches:",clear:"Clear",
  sorts:["Price: low to high","Price: high to low","Top rated"],filters:["4+ stars only","Free shipping"],
  searching:"Searching all stores...",empty:"Type a product and tap Search",none:"No products found",pick:"Select at least one store",
  shipNo:"Shipping unknown",shipFree:"Free shipping",shipPlus:"shipping",noRate:"No rating",
  oneList:"All stores in one list · Sort: ",
  fxt:"Prices converted to ILS at approx. USD rate ",fxg:", GBP rate ",fxt2:" (source: ",fxt3:"). Store prices may differ.",
  missT:"No live data from ",missM:" (the store blocks data fetching or returned nothing right now). Their tiles in the list open the search in the store.",
  lt1:"No live data right now",lt2:"Tap to open the store search",ltSearch:"Search ",
  sumRange:"Price range: ",sumAvg:" (site average)",sumNoRate:"No site rating",sumGo:"Tap: cheapest item",sumItems:" items",
  noApi:"The data server is unavailable right now. Each button opens your search directly in the store, with the sort and filters the store supports. If the store app is installed it will usually open.",
  lnkD1:"Price range and rating: only with live data · ",lnkOn:"On: ",lnkOff:"Not supported in link: ",lnkSort:["Sort by price","Rating filter","Free shipping"],lnkDirect:"Direct search",
  setT:"Settings",setLang:"Language",setCur:"Currency",setSort:"Default sort",setClear:"Clear search history",langs:["עברית","English"],curs:["₪ ILS","$ USD"]}
};
const st=JSON.parse(localStorage.getItem("shopst2")||"null")||{f:{},s:{amazon:1,ali:1,temu:1,shein:1,next:1}};
if(!st.sort)st.sort="asc";
if(!st.lang)st.lang="he";
if(!st.cur)st.cur="ils";
const T=()=>I18N[st.lang]||I18N.he;
const $=id=>document.getElementById(id);
let RATE=null,RATEINFO="",GBPRATE=null,USDGBP=null;
async function loadRate(){
 try{const c=JSON.parse(localStorage.getItem("ilsrate")||"null");if(c&&Date.now()-c.t<6*3600e3){RATE=c.r;GBPRATE=c.g||null;USDGBP=c.ug||null;RATEINFO=c.i;return}}catch(e){}
 try{const r=await fetch("https://open.er-api.com/v6/latest/USD");const d=await r.json();if(d.rates&&d.rates.ILS){RATE=d.rates.ILS;if(d.rates.GBP){USDGBP=d.rates.GBP;GBPRATE=d.rates.ILS/d.rates.GBP}RATEINFO="open.er-api.com";}}catch(e){}
 if(!RATE)try{const r=await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=ILS,GBP");const d=await r.json();RATE=d.rates.ILS;if(d.rates.GBP){USDGBP=d.rates.GBP;GBPRATE=d.rates.ILS/d.rates.GBP}RATEINFO="frankfurter.dev (ECB)"}catch(e){}
 if(RATE)localStorage.setItem("ilsrate",JSON.stringify({t:Date.now(),r:RATE,g:GBPRATE,ug:USDGBP,i:RATEINFO}));
}
const toDisp=it=>{
 const c=it.currency||"$";
 if(st.cur==="usd"){
  if(c==="£"&&USDGBP)return {p:it.price/USDGBP,s:it.shipping==null?null:it.shipping/USDGBP,ils:false,c:"$"};
  return {p:it.price,s:it.shipping,ils:false,c};
 }
 if(c==="₪")return {p:it.price,s:it.shipping,ils:true,real:true,c};
 if(c==="$"&&RATE)return {p:it.price*RATE,s:it.shipping==null?null:it.shipping*RATE,ils:true,real:false,c};
 if(c==="£"&&GBPRATE)return {p:it.price*GBPRATE,s:it.shipping==null?null:it.shipping*GBPRATE,ils:true,real:false,c};
 return {p:it.price,s:it.shipping,ils:false,c};
};
const num=n=>{const r=Math.round(n*10)/10;return Number.isInteger(r)?String(r):r.toFixed(1)};
const money=v=>v.ils?num(v.p)+" ₪":(v.c||"")+num(v.p);
const moneyS=v=>v.ils?num(v.s)+" ₪":(v.c||"")+num(v.s);
function save(){localStorage.setItem("shopst2",JSON.stringify(st))}
function pills(box,items,obj){
 box.innerHTML="";
 items.forEach(([id,n])=>{const l=document.createElement("label");l.className="pill"+(obj[id]?" on":"");
  l.innerHTML='<input type="checkbox"'+(obj[id]?" checked":"")+'>'+n;
  l.querySelector("input").onchange=e=>{obj[id]=e.target.checked?1:0;l.classList.toggle("on",e.target.checked);save();if($("q").value.trim())run()};
  box.appendChild(l)});
}
function sortpills(box,names){
 box.innerHTML="";
 ["asc","desc","rating"].forEach((id,i)=>{const l=document.createElement("label");l.className="pill sel"+(st.sort===id?" on":"");
  l.innerHTML='<input type="radio" name="sort"'+(st.sort===id?" checked":"")+'>'+names[i];
  l.querySelector("input").onchange=()=>{st.sort=id;save();renderSort();if($("q").value.trim())run()};
  box.appendChild(l)});
}
function renderSort(){sortpills($("sorts"),T().sorts)}
function renderAll(){
 const t=T();
 document.documentElement.lang=st.lang;document.documentElement.dir=t.dir;
 $("Ltitle").textContent=t.title;$("Lgo").textContent=t.go;$("q").placeholder=t.ph;
 $("Lsort").textContent=t.sort;$("Lfilter").textContent=t.filter;$("Lstores").textContent=t.stores;$("Lhist").textContent=t.recent;
 if(!$("res").dataset.busy)$("res").innerHTML='<div class="empty">'+t.empty+'</div>';
 renderSort();
 pills($("filters"),[["rating",t.filters[0]],["ship",t.filters[1]]],st.f);
 pills($("stores"),STORES.map(s=>[s.id,s.n]),st.s);
 renderHist();renderPanel();
}
function hist(){try{return JSON.parse(localStorage.getItem("shophist")||"[]")}catch(e){return[]}}
function addHist(t){let h=hist().filter(x=>x!==t);h.unshift(t);localStorage.setItem("shophist",JSON.stringify(h.slice(0,8)));renderHist()}
function renderHist(){
 const h=hist(),row=$("histrow");
 if(!h.length){row.style.display="none";return}
 row.style.display="flex";
 const box=$("hist");box.innerHTML="";
 h.forEach(t=>{const b=document.createElement("button");b.type="button";b.className="pill hp";b.textContent=t;
  b.onclick=()=>{$("q").value=t;run()};box.appendChild(b)});
 const c=document.createElement("button");c.type="button";c.className="pill hp hclear";c.textContent=T().clear;
 c.onclick=()=>{localStorage.removeItem("shophist");renderHist()};box.appendChild(c);
}
function optRow(parent,label,names,cur,cb){
 const d=document.createElement("div");d.className="pr";
 const tt=document.createElement("div");tt.className="t";tt.textContent=label;d.appendChild(tt);
 const r=document.createElement("div");r.className="row";r.style.marginTop="0";
 names.forEach((n,i)=>{const l=document.createElement("label");l.className="pill sel"+(i===cur?" on":"");
  l.innerHTML='<input type="radio"'+(i===cur?" checked":"")+'>'+n;
  l.querySelector("input").onchange=()=>{cb(i)};r.appendChild(l)});
 d.appendChild(r);parent.appendChild(d);
}
function renderPanel(){
 const t=T(),p=$("panel");p.innerHTML="";
 const tt=document.createElement("div");tt.className="pt";tt.textContent=t.setT;p.appendChild(tt);
 optRow(p,t.setLang,t.langs,st.lang==="he"?0:1,i=>{st.lang=i===0?"he":"en";save();renderAll();if($("q").value.trim())run()});
 optRow(p,t.setCur,t.curs,st.cur==="ils"?0:1,i=>{st.cur=i===0?"ils":"usd";save();renderAll();if($("q").value.trim())run()});
 optRow(p,t.setSort,t.sorts,["asc","desc","rating"].indexOf(st.sort),i=>{st.sort=["asc","desc","rating"][i];save();renderAll();if($("q").value.trim())run()});
 const b=document.createElement("button");b.type="button";b.className="pbtn";b.textContent=t.setClear;
 b.onclick=()=>{localStorage.removeItem("shophist");renderHist()};p.appendChild(b);
}
$("gear").onclick=e=>{e.stopPropagation();$("panel").classList.toggle("open")};
document.addEventListener("click",e=>{const p=$("panel");if(p.classList.contains("open")&&!p.contains(e.target))p.classList.remove("open")});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function stars(r){if(r==null)return"";const k=Math.round(r);return "★".repeat(k)+"☆".repeat(5-k)+" "+Number(r).toFixed(1)}
function card(it){
 const t=T();
 const s=STORES.find(x=>x.id===it.store)||{n:it.store,c:"#444"};
 const v=toDisp(it);
 const approx=(v.ils&&!v.real)?"≈ ":"";
 let ship;
 if(v.s==null){ship=t.shipNo}
 else if(v.s===0){ship=t.shipFree}
 else{ship="+ "+moneyS(v)+" "+t.shipPlus}
 return '<a class="card" href="'+esc(it.url)+'" style="position:relative"><img loading="lazy" src="'+esc(it.image||"")+'" alt=""><span class="tag" style="background:'+s.c+';position:absolute;top:6px;right:6px;margin:0;opacity:.92">'+s.n+'</span><div class="b" style="text-align:center"><div class="p">'+approx+money(v)+'</div><div class="s">'+ship+'</div><div class="st" style="text-align:center">'+(it.rating!=null?stars(it.rating):t.noRate)+'</div></div></a>';
}
function linkTile(s,q){
 const t=T();
 return '<a class="card" href="'+esc(s.url(q,st.f))+'"><div style="aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f4f4f6;gap:10px"><div style="width:56px;height:56px;border-radius:16px;background:'+s.c+';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:22px">'+s.l+'</div><div style="font-weight:700;font-size:15px">'+t.ltSearch+s.n+'</div></div><div class="b" style="text-align:center"><div class="s">'+t.lt1+'</div><div class="s">'+t.lt2+'</div></div></a>';
}
async function run(){
 const t=T();
 const raw=$("q").value.trim();if(!raw)return;
 addHist(raw);
 const q=encodeURIComponent(raw);const sel=STORES.filter(s=>st.s[s.id]);
 const out=$("res");out.dataset.busy="1";
 if(!sel.length){out.innerHTML='<div class="empty">'+t.pick+'</div>';delete out.dataset.busy;return}
 if(window.SHOP_API){
  out.innerHTML='<div class="empty">'+t.searching+'</div>';
  try{
   const u=window.SHOP_API+"/search?q="+q+"&stores="+sel.map(s=>s.id).join(",");
   let d=await (await fetch(u)).json();
   if((d.unavailable||[]).length){await new Promise(r=>setTimeout(r,1200));try{const d2=await (await fetch(u)).json();if((d2.items||[]).length>(d.items||[]).length)d={items:d2.items,unavailable:(d.unavailable||[]).filter(x=>(d2.unavailable||[]).includes(x))};}catch(e){}}
   let items=d.items||[];
   if(st.f.ship)items=items.filter(i=>i.shipping===0);
   if(st.f.rating)items=items.filter(i=>i.rating!=null&&i.rating>=4);
   items=items.filter(i=>typeof i.price==="number");
   await loadRate();const key=i=>{const v=toDisp(i);return v.p+(v.s||0)};
   if(st.sort==="asc")items.sort((a,b)=>key(a)-key(b));
   else if(st.sort==="desc")items.sort((a,b)=>key(b)-key(a));
   else items.sort((a,b)=>(b.rating||-1)-(a.rating||-1));
   const miss=(d.unavailable||[]).map(id=>STORES.find(s=>s.id===id)).filter(Boolean).filter(s=>st.s[s.id]);
   let h="";
   const have=sel.filter(s=>items.some(i=>i.store===s.id));
   h+=have.map(s=>summary(s,items.filter(i=>i.store===s.id))).join("");
   const sortName=T().sorts[["asc","desc","rating"].indexOf(st.sort)];
   if(items.length)h+='<div class="lbl" style="margin:6px 2px">'+t.oneList+sortName+'</div>';
   h+=items.length?'<div class="grid">'+items.map(card).join("")+miss.map(s=>linkTile(s,q)).join("")+'</div>':'';
   if(!items.length)h+=miss.length?'<div class="grid">'+miss.map(s=>linkTile(s,q)).join("")+'</div>':'<div class="empty">'+t.none+'</div>';
   if(st.cur==="ils"&&RATE&&items.some(i=>["$","£"].includes(i.currency||"$"))){let fxs=t.fxt+RATE.toFixed(3);if(GBPRATE&&items.some(i=>(i.currency||"$")==="£"))fxs+=t.fxg+GBPRATE.toFixed(3);h+='<div class="lbl" style="margin-top:10px">'+fxs+t.fxt2+RATEINFO+t.fxt3+'</div>'}
   if(miss.length)h+='<div class="note" style="margin-top:10px">'+t.missT+miss.map(s=>s.n).join(", ")+t.missM+'</div>';
   out.innerHTML=h;delete out.dataset.busy;return;
  }catch(e){}
 }
 out.innerHTML='<div class="note">'+t.noApi+'</div>'+sel.map(links(q)).join("");
 delete out.dataset.busy;
}
function summary(s,its){
 const t=T();
 const vs=its.map(toDisp),ps=vs.map(v=>v.p);
 const rs=its.filter(i=>i.rating!=null).map(i=>i.rating);
 const avg=rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:null;
 const m0=Math.min(...ps),m1=Math.max(...ps);
 const fmt=p=>{const v={p:p,s:null,ils:vs[0].ils,c:vs[0].c};return money(v)};
 const rng=(m0===m1?fmt(m0):fmt(m0)+" - "+fmt(m1));
 return '<a class="store" href="'+esc(its[0].url)+'"><div class="dot" style="background:'+s.c+'">'+s.l+'</div><div><div class="n">'+s.n+' ('+its.length+t.sumItems+')</div><div class="d">'+t.sumRange+'<b>'+(vs[0].ils&&!vs[0].real?"≈ ":"")+rng+'</b></div><div class="st" style="text-align:right">'+(avg!=null?stars(avg)+t.sumAvg:t.sumNoRate)+'</div><div class="d">'+t.sumGo+'</div></div><div class="go">›</div></a>';
}
function links(q){const f=st.f;const t=T();return s=>{
 const on=[];const off=[];
 [["price",t.lnkSort[0]],["rating",t.lnkSort[1]],["ship",t.lnkSort[2]]].forEach(([k,n])=>{if(f[k])(s.sup[k]?on:off).push(n)});
 const d=t.lnkD1+((on.length?t.lnkOn+on.join(", "):"")+(off.length?(on.length?" · ":"")+t.lnkOff+off.join(", "):"")||t.lnkDirect);
 return '<a class="store" href="'+s.url(q,f)+'"><div class="dot" style="background:'+s.c+'">'+s.l+'</div><div><div class="n">'+t.ltSearch+s.n+'</div><div class="d">'+d+'</div></div><div class="go">›</div></a>'}}
$("f").onsubmit=e=>{e.preventDefault();$("q").blur();run()};
renderAll();
