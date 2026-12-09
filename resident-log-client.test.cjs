const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const settle=async()=>{for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));};
function page(t,{failure=false,partial=false}={}){const w=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://example.test/',runScripts:'outside-only'}).window;t.after(()=>w.close());const session={ok:true,residentVerified:true,email:'resident@example.com',flat:'A-101',token:'private-session-token',expires:Date.now()+86400000};w.localStorage.setItem('saiVistaResidentSession',JSON.stringify(session));w.SaiVistaGalleryConfig={endpoint:'https://example.test/auth'};w.SaiVistaVisitConfig={endpoint:'https://example.test/visit'};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};const intervals=new Map(),calls=[];let disconnected=0;w.IntersectionObserver=class{observe(){}disconnect(){disconnected++;}};w.setInterval=(fn,delay)=>{intervals.set(delay,fn);return delay;};w.clearInterval=id=>intervals.delete(id);w.fetch=async(url,options)=>{const d=JSON.parse(options.body.get('payload'));if(d.action==='gallery-resident-status')return {ok:true,json:async()=>session};assert.equal(d.action,'gallery-site-events');assert.equal(url,w.SaiVistaVisitConfig.endpoint);assert.match(url,/AKfycbxXf8/);assert.equal(options.cache,'no-store');assert.equal(d.token,session.token);assert.equal('email' in d,false);calls.push(d);if(failure&&calls.length===1)throw Error('offline');return {ok:true,json:async()=>({ok:true,acknowledgedIds:partial&&calls.length===1?[]:d.events.map(x=>x.id)})};};w.eval(fs.readFileSync('assets/resident-access-v6.js','utf8'));return {w,calls,pulse:async delay=>{intervals.get(delay)?.();await settle();},disconnected:()=>disconnected};}
test('visit logs use authenticated endpoint and retry identical event IDs after network failure',async t=>{const p=page(t,{failure:true});await settle();assert.equal(p.calls.length,1);assert.equal(p.calls[0].events[0].type,'entry');await p.pulse(10000);assert.equal(p.calls.length,2);assert.equal(p.calls[0].events[0].id,p.calls[1].events[0].id);assert.equal(p.calls[0].release,p.w.document.querySelector('meta[name="site-release"]').content);await p.pulse(10000);assert.equal(p.calls.length,2);});
test('server acknowledgements control removal; signing out clears queued activity and observers',async t=>{const p=page(t,{partial:true});await settle();await p.pulse(10000);assert.equal(p.calls.length,2);assert.equal(p.calls[0].events[0].id,p.calls[1].events[0].id);p.w.document.querySelector('a[href="#marathonArchive"]').click();p.w.dispatchEvent(new p.w.Event('sai-vista-private-signed-out'));await p.pulse(10000);assert.equal(p.calls.length,2);assert.equal(p.disconnected(),1);});

test('a guest can open the marathon film and photo gallery without unlocking resident data', async t => {
 const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://example.test/#home',runScripts:'outside-only'});
 const w=dom.window,d=w.document;
 t.after(()=>w.close());
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;};
 w.IntersectionObserver=class {observe(){} disconnect(){}};
 let requests=0;
 w.fetch=async()=>{requests++;throw Error('Unexpected request');};
 for(const file of ['assets/resident-access-v10.js','marathon-archive.js'])w.eval(fs.readFileSync(file,'utf8'));
 assert.equal(d.getElementById('residentGate').open,true);
 d.getElementById('continueAsGuest').click();
 assert.equal(d.getElementById('residentGate').open,false);
 assert.equal(d.documentElement.classList.contains('guest-mode'),true);
 assert.equal(w.SaiVistaResidentReady,false);
 assert.match(d.querySelector('#marathonVideo iframe').src,/JaDC38TFr8w/);
 d.getElementById('playMarathonPart2').click();
 assert.match(d.querySelector('#marathonVideo iframe').src,/8z3DgoqAYqI/);
 d.getElementById('openMarathonPhotos').click();
 assert.equal(d.getElementById('marathonPhotosDialog').open,true);
 await assert.rejects(w.SaiVistaFinanceRequest('https://example.test/finance'),/verified residents/);
 assert.equal(requests,0);
});
