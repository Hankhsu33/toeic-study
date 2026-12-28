self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const url=e.request.url,base=self.registration.scope
 if(!url.startsWith(base)||!/[.](mp3|wav)$/i.test(url))return
 e.respondWith((async()=>{
 const client=await clients.get(e.clientId)
 if(!client)return new Response(null,{status:403})
 const channel=new MessageChannel()
 const bytes=await new Promise(resolve=>{
 channel.port1.onmessage=evt=>resolve(evt.data)
 client.postMessage(decodeURIComponent(url.slice(base.length)),[channel.port2])
 })
 if(!bytes)return new Response(null,{status:404})
 const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Cache-Control':'no-store'}
 const range=/bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range')||'')
 if(!range)return new Response(bytes,{headers})
 const start=Number(range[1]),end=Math.min(Number(range[2]||bytes.byteLength-1),bytes.byteLength-1)
 if(start>end)return new Response(null,{status:416})
 headers['Content-Range']='bytes '+start+'-'+end+'/'+bytes.byteLength
 headers['Content-Length']=String(end-start+1)
 return new Response(bytes.slice(start,end+1),{status:206,headers})
 })())
})
