import {createServer} from 'node:http';
import {InputError,search} from './search.ts';
const port=8791;
let busy=false;
createServer(async(req,res)=>{
  const origin=req.headers.origin;
  const allowed=origin && (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)||origin===process.env.PHARMALERT_REVIEW_ORIGIN);
  if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host??'') || (origin && !allowed)){res.writeHead(403).end();return;}
  if(allowed)res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Headers','content-type');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if(req.url!=='/review'){res.writeHead(404).end();return;}
  if(req.method==='OPTIONS'){res.writeHead(204).end();return;}
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'){res.writeHead(415).end();return;}
  const send=(status:number,value:unknown)=>{if(!res.destroyed)res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(value));};
  if(busy){send(429,{error:'Another label search is running. Try again shortly.'});return;}
  busy=true;
  const ctl=new AbortController();
  res.once('close',()=>ctl.abort());
  try{
    let body='';
    for await(const part of req){body+=part;if(body.length>2048)throw new InputError('Request too large.');}
    send(200,await search(JSON.parse(body)?.ingredients,ctl.signal));
  }catch(e){send(e instanceof InputError || e instanceof SyntaxError?400:503,{error:e instanceof Error?e.message:'Search unavailable.'});}
  finally{busy=false;}
}).listen(port,'127.0.0.1',()=>console.log('PharmAlert label search listening on 127.0.0.1:'+port));
