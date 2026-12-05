// Cloudflare Worker (לא פרוס): מחפש ב-Amazon ו-AliExpress מצד שרת ומחזיר JSON לאפליקציה.
const UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1";
function parseAli(h){
 const i=h.indexOf('"itemList":{"content":[');if(i<0)return[];
 let s=h.indexOf("[",i),d=0,e=s;
 for(;e<h.length;e++){const c=h[e];if(c==="[")d++;else if(c==="]"){d--;if(!d)break}}
 let arr;try{arr=JSON.parse(h.slice(s,e+1))}catch(_){return[]}
 return arr.filter(x=>x.productId&&x.prices).map(x=>({store:"ali",title:x.title?.displayTitle,image:x.image?.imgUrl?"https:"+x.image.imgUrl:"",
  price:x.prices.salePrice?.minPrice,currency:"$",
  shipping:(x.sellingPoints||[]).some(p=>/free shipping/i.test(p.tagContent?.tagText||""))?0:null,
  rating:x.evaluation?.starRating??null,url:"https://www.aliexpress.com/item/"+x.productId+".html"}));
}
function parseAmazon(h){
 const out=[];const parts=h.split('data-component-type="s-search-result"').slice(1);
 for(const p of parts){
  const asin=(p.match(/data-asin="(\w{10})"/)||[])[1];if(!asin)continue;
  const title=(p.match(/<h2[^>]*>[\s\S]*?<span[^>]*>([^<]+)<\/span>/)||[])[1];
  const price=(p.match(/a-offscreen">\$([\d,.]+)</)||[])[1];
  const rating=(p.match(/(\d\.\d) out of 5/)||[])[1];
  const image=(p.match(/class="s-image"[^>]*src="([^"]+)"/)||[])[1];
  if(!title||!price)continue;
  out.push({store:"amazon",title,image,price:parseFloat(price.replace(/,/g,"")),currency:"$",
   shipping:/FREE delivery|FREE Shipping/i.test(p)?0:null,rating:rating?parseFloat(rating):null,url:"https://www.amazon.com/dp/"+asin});
 }
 return out;
}
// Apify actors for Temu / Shein / Next — pay-per-result on the free monthly credit.
const APIFY={
 temu:{id:"memo23~temu-scraper",
  inp:q=>({searchQueries:[q],maxItems:20,maxItemsPerSearch:20,sort:"relevance"}),
  map:i=>({store:"temu",title:i.title||"",image:i.primaryImage||((i.images||[])[0])||"",
   price:+i.price||null,currency:i.currency==="USD"?"$":(i.currency||"$"),
   shipping:null,rating:i.rating??null,url:i.url||""})},
 shein:{id:"scrapeunblocker~shein-search-scraper",
  inp:q=>({query:q,max_results:20,sort:"relevance"}),
  map:i=>({store:"shein",title:i.title||"",image:i.image||i.image_url||i.imageUrl||"",
   price:parseFloat(String(i.price??"").replace(/[^0-9.]/g,""))||null,
   currency:(!i.currency||i.currency==="USD")?"$":i.currency,
   shipping:null,rating:i.rating!=null?+i.rating:null,url:i.url||i.product_url||""})},
 next:{id:"shahidirfan~next-co-uk-product-scraper",
  inp:q=>({keyword:q,results_wanted:20,max_pages:1}),
  map:i=>({store:"next",title:i.title||"",image:i.image||i.imageUrl||i.image_url||"",
   price:parseFloat(String(i.price??i.minPrice??i.maxPrice??"").replace(/[^0-9.]/g,""))||null,
   currency:"\u00a3",
   shipping:null,rating:i.rating!=null?+i.rating:null,url:i.url||i.link||i.productUrl||""})}
};
// Runs one actor via run-sync; throws on HTTP error (402/403 = credit/payment issue) or bad shape.
async function apify(store,q,env){
 if(!env||!env.APIFY_TOKEN)throw new Error("no token");
 const a=APIFY[store];
 const r=await fetch("https://api.apify.com/v2/acts/"+a.id+"/run-sync-get-dataset-items?token="+env.APIFY_TOKEN+"&timeout=100",
  {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(a.inp(q))});
 if(!r.ok)throw new Error("apify "+r.status);
 const arr=await r.json();
 if(!Array.isArray(arr))throw new Error("bad payload");
 return arr.map(a.map).filter(x=>x.title&&x.url&&typeof x.price==="number"&&x.price>0);
}
const H={"Access-Control-Allow-Origin":"*","content-type":"application/json"};
export default{async fetch(req,env){
 const u=new URL(req.url);const q=u.searchParams.get("q")||"";
 const want=(u.searchParams.get("stores")||"amazon,ali").split(",");
 const items=[],unavailable=[];
 const AH={"user-agent":UA,"accept":"text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8","accept-language":"en-US,en;q=0.9"};
 const get=url=>fetch(url,{headers:{...AH,...(url.includes("aliexpress")?{"accept-language":"en-US,en;q=0.9"}:{})}}).then(r=>r.text());
 const getAmz=async url=>{let a=[];for(let i=0;i<4&&!a.length;i++){if(i)await new Promise(r=>setTimeout(r,600*i));const u2=i?url+"&crid="+Math.random().toString(36).slice(2,10)+"&sprefix="+Math.random().toString(36).slice(2,8):url;a=parseAmazon(await get(u2));}return a;};
 const jobs=[];
 if(want.includes("amazon"))jobs.push(getAmz("https://www.amazon.com/s?k="+encodeURIComponent(q)).then(a=>{a.length?items.push(...a):unavailable.push("amazon")}).catch(()=>unavailable.push("amazon")));
 if(want.includes("ali"))jobs.push(get("https://www.aliexpress.com/w/wholesale-"+encodeURIComponent(q)+".html").then(parseAli).then(a=>{a.length?items.push(...a):unavailable.push("ali")}).catch(()=>unavailable.push("ali")));
 for(const s of want){if(s in APIFY)jobs.push(apify(s,q,env).then(a=>{a.length?items.push(...a):unavailable.push(s)}).catch(()=>unavailable.push(s)))}
 await Promise.all(jobs);
 return new Response(JSON.stringify({items,unavailable}),{headers:H});
}};
