// TEST DOUBLE for the external music provider contract (not a real catalogue)
import http from "http"; import fs from "fs"; import path from "path";
const dir = "/home/claude/t/audio";
const files = fs.readdirSync(dir);
const track = (i) => ({ performer:{name:"Test Artist",id:1}, album:{ image:{small:"",thumbnail:"",large:""}, title:"Test Album", duration:14, parental_warning:false, id:"a"+i, release_date_original:"2026-01-01"}, track_number:i+1, title:files[i].replace(".mp3",""), duration:14, parental_warning:false, id:100+i });
http.createServer((req,res)=>{
  const u = new URL(req.url,"http://x");
  res.setHeader("Access-Control-Allow-Origin","*");
  if(u.pathname==="/api/search"){ const q=(u.searchParams.get("q")||"").toLowerCase(); const items=files.map((f,i)=>track(i)).filter(t=>t.title.toLowerCase().includes(q)); res.setHeader("content-type","application/json"); return res.end(JSON.stringify({data:{tracks:{limit:20,offset:0,total:items.length,items}}})); }
  if(u.pathname==="/api/track"){ const i=Number(u.searchParams.get("id"))-100; res.setHeader("content-type","application/json"); return res.end(JSON.stringify({success:true,data:{url:`http://127.0.0.1:9090/audio/${encodeURIComponent(files[i])}`}})); }
  if(u.pathname.startsWith("/audio/")){ const f=path.join(dir,decodeURIComponent(u.pathname.slice(7))); res.setHeader("content-type","audio/mpeg"); return fs.createReadStream(f).pipe(res); }
  res.statusCode=404; res.end();
}).listen(9090,"127.0.0.1",()=>console.log("provider up"));
