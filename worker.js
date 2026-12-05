// Cloudflare Worker (לא פרוס): מחפש ב-Amazon ו-AliExpress מצד שרת ומחזיר JSON לאפליקציה.
const UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1";
export function parseAli(h){
 const i=h.indexOf('"itemList":{"content":[');if(i<0)return[];
 let s=h.indexOf("[",i),d=0,e=s;
 for(;e<h.length;e++){const c=h[e];if(c==="[")d++;else if(c==="]"){d--;if(!d)break}}
 let arr;try{arr=JSON.parse(h.slice(s,e+1))}catch(_){return[]}
 return arr.filter(x=>x.productId&&x.prices).map(x=>({store:"ali",title:x.title?.displayTitle,image:x.image?.imgUrl?"https:"+x.image.imgUrl:"",
  price:x.prices.salePrice?.minPrice,currency:"$",
  shipping:(x.sellingPoints||[]).some(p=>/free shipping/i.test(p.tagContent?.tagText||""))?0:null,
  rating:x.evaluation?.starRating??null,url:"https://www.aliexpress.com/item/"+x.productId+".html"}));
}
export function parseAmazon(h){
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
const H={"Access-Control-Allow-Origin":"*","content-type":"application/json"};
export default{async fetch(req){
 const u=new URL(req.url);const q=u.searchParams.get("q")||"";
 const want=(u.searchParams.get("stores")||"amazon,ali").split(",");
 const items=[],unavailable=[];
 const AH={"user-agent":UA,"accept":"text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8","accept-language":"en-US,en;q=0.9"};
 const get=url=>fetch(url,{headers:{...AH}}).then(r=>r.text());
 const getAmz=async url=>{let a=[];for(let i=0;i<4&&!a.length;i++){if(i)await new Promise(r=>setTimeout(r,600*i));const u2=i?url+"&crid="+Math.random().toString(36).slice(2,10)+"&sprefix="+Math.random().toString(36).slice(2,8):url;a=parseAmazon(await get(u2));}return a;};
 const jobs=[];
 if(want.includes("amazon"))jobs.push(getAmz("https://www.amazon.com/s?k="+encodeURIComponent(q)).then(a=>{a.length?items.push(...a):unavailable.push("amazon")}).catch(()=>unavailable.push("amazon")));
 if(want.includes("ali"))jobs.push(get("https://www.aliexpress.com/w/wholesale-"+encodeURIComponent(q)+".html").then(parseAli).then(a=>{a.length?items.push(...a):unavailable.push("ali")}).catch(()=>unavailable.push("ali")));
 for(const s of want)if(!["amazon","ali"].includes(s))unavailable.push(s);
 await Promise.all(jobs);
 return new Response(JSON.stringify({items,unavailable}),{headers:H});
}};
