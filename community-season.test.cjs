const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
function page(hash='') {
 const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://example.org/'+hash,runScripts:'outside-only'});
 dom.window.HTMLElement.prototype.scrollIntoView=function(){};
 dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new dom.window.Event('close'));};
 for(const file of ['event-registration-config.js','navratri-layout.js','community-season.js','site-data.js']) dom.window.eval(fs.readFileSync(file,'utf8'));
 return dom;
}
test('community home and archives preserve sections and reveal deep links',()=>{
 const dom=page('#navratriProgramme'),d=dom.window.document;
 assert.match(d.querySelector('#home').textContent,/Thank you, Sai Vista family!/);
 for(const id of ['navratriHero','navratriProgramme','weekendMusic','navratriSongs','navratriDays','raasRangArchive']) assert.ok(d.querySelector('#navratriArchive').contains(d.getElementById(id)),id);
 assert.ok(d.querySelector('#navratriArchive details').open);
 assert.ok(d.querySelector('#archive').contains(d.getElementById('registration')));
 assert.equal(d.querySelectorAll('#home').length,1);
 dom.window.close();
});
test('Navratri archive is a separate view and nested links select the right festival',(t)=>{
 const dom=page(),w=dom.window,d=w.document;
 t.after(()=>dom.window.close());
 w.eval(['event-registration-model.js','event-ux.js','festival-experience.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n'));
 d.dispatchEvent(new w.Event('DOMContentLoaded'));
 assert.equal(d.getElementById('navratriArchive').hidden,true);
 w.location.hash='#navratriProgramme';w.dispatchEvent(new w.HashChangeEvent('hashchange'));
 assert.equal(d.body.dataset.view,'navratriArchive');assert.equal(d.getElementById('home').hidden,true);
 assert.equal(d.getElementById('navratriArchive').hidden,false);
 w.location.hash='#raasRangPreview';w.dispatchEvent(new w.HashChangeEvent('hashchange'));
 assert.equal(d.body.dataset.view,'navratriArchive');
 dom.window.close();
});

test('marathon race content lives in its own archive',()=>{
 const dom=page(),w=dom.window,d=w.document;
 const banner=d.getElementById('marathonInterest');assert.ok(d.getElementById('marathonArchive').contains(banner));assert.match(d.querySelector('#marathonThanks h2').textContent,/Thank you/);assert.match(banner.textContent,/29 NOVEMBER 2026/);assert.equal(d.querySelector('[data-marathon-open], #marathonSizeCharts'),null);assert.equal(d.querySelectorAll('[data-interest-open]').length,0);assert.equal(d.getElementById('marathonInterestDialog'),null);assert.ok(d.querySelector('.mobile-nav a[href="#marathonArchive"]'));assert.equal(d.getElementById('marathonEntryDialog'),null);
 w.close();
});

test('Home prevents the native thank-you anchor jump and restores the main view',(t)=>{
 const dom=page('#navratriArchive'),w=dom.window,d=w.document;let top;
 t.after(()=>dom.window.close());
 w.scrollTo=options=>{top=options.top;};
 w.eval(['event-registration-model.js','event-ux.js','festival-experience.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n'));
 d.dispatchEvent(new w.Event('DOMContentLoaded'));
 const click=new w.MouseEvent('click',{bubbles:true,cancelable:true});
 d.querySelector('#siteNav a[href="#home"]').dispatchEvent(click);
 assert.equal(click.defaultPrevented,true);assert.equal(w.location.hash,'#home');
 assert.equal(d.body.dataset.view,'main');assert.equal(top,0);assert.equal(d.getElementById('navratriArchive').hidden,true);
 dom.window.close();
});

test('marathon archive handles nested links and opens the photo gallery only on request', t => {
 const dom=page('#marathonRoute'),w=dom.window,d=w.document;
 t.after(()=>w.close());
 w.eval(['event-registration-model.js','event-ux.js','festival-experience.js','marathon-archive.js'].map(file=>fs.readFileSync(file,'utf8')).join('\n'));
 d.dispatchEvent(new w.Event('DOMContentLoaded'));
 assert.equal(d.body.dataset.view,'marathonArchive');
 assert.equal(d.getElementById('marathonThanks').hidden,true);
 assert.equal(d.querySelector('#marathonArchive .archive-switcher a[aria-current]').hash,'#marathonArchive');
 assert.equal(d.querySelector('#marathonArchive #marathonVideo, #marathonArchive #openMarathonPhotos'),null);
 d.querySelector('.view-back[href="#home"]').click();
 assert.equal(d.getElementById('marathonArchive').hidden,true);
 assert.equal(d.getElementById('marathonThanks').hidden,false);
 assert.ok(d.querySelector('#marathonThanks #marathonVideo'));
 assert.ok(d.querySelector('#marathonThanks #openMarathonPhotos'));
 const dialog=d.getElementById('marathonPhotosDialog'),frame=dialog.querySelector('iframe');
 assert.equal(frame.hasAttribute('src'),false);
 d.getElementById('openMarathonPhotos').click();
 assert.equal(dialog.open,true);
 assert.match(frame.src,/drive\.google\.com\/embeddedfolderview\?id=/);
 dialog.close();
 assert.equal(frame.hasAttribute('src'),false);
 const players=d.querySelectorAll('#marathonVideo iframe');
 assert.equal(players.length,1);
 const video=new URL(players[0].src);
 assert.equal(video.origin,'https://www.youtube-nocookie.com');
 assert.equal(video.pathname,'/embed/JaDC38TFr8w');
 assert.equal(video.searchParams.has('playlist'),false);
 const part2=d.getElementById('playMarathonPart2');
 assert.equal(part2.hidden,false);
 part2.click();
 assert.equal(d.querySelector('#marathonVideo iframe'),players[0]);
 const second=new URL(players[0].src);
 assert.equal(second.pathname,'/embed/8z3DgoqAYqI');
 assert.equal(second.searchParams.get('autoplay'),'1');
 const part1=d.getElementById('playMarathonPart1');
 assert.equal(part1.hidden,false);
 part1.click();
 assert.equal(d.querySelector('#marathonVideo iframe'),players[0]);
 const first=new URL(players[0].src);
 assert.equal(first.pathname,'/embed/JaDC38TFr8w');
 assert.equal(first.searchParams.has('playlist'),false);
 assert.doesNotMatch(d.querySelector('.marathon-recap-film').textContent,/Part 2 follows Part 1 automatically/);
 assert.equal(d.getElementById('marathonVideoPlaceholder').hidden,true);
});

test('marathon photo popup resizes and steps through photos in the same frame', async t => {
 const dom=page(),w=dom.window,d=w.document;
 t.after(()=>dom.window.close());
 w.SaiVistaMarathonConfig={endpoint:'https://example.org/photos'};
 w.fetch=async()=>({json:async()=>({ok:true,photos:[{id:'first-photo',name:'First.jpg'},{id:'second-photo',name:'Second.jpg'}]})});
 w.eval(fs.readFileSync('marathon-archive.js','utf8'));
 const dialog=d.getElementById('marathonPhotosDialog'),frame=dialog.querySelector('iframe');
 d.getElementById('openMarathonPhotos').click();
 await new Promise(resolve=>setImmediate(resolve));
 const grid=d.getElementById('marathonPhotoThumbnails');
 assert.equal(grid.hidden,false);
 assert.equal(grid.querySelectorAll('button img[loading="lazy"]').length,2);
 assert.equal(frame.hasAttribute('src'),false);
 grid.querySelector('button').click();
 assert.match(frame.src,/first-photo\/preview$/);
 assert.equal(dialog.dataset.size,'maximized');
 d.getElementById('nextMarathonPhoto').click();
 assert.match(frame.src,/second-photo\/preview$/);
 dialog.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',cancelable:true}));
 assert.match(frame.src,/first-photo\/preview$/);
 const back=d.getElementById('backToMarathonThumbnails');
 back.click();
 assert.equal(grid.hidden,false);
 assert.equal(frame.hasAttribute('src'),false);
 assert.equal(d.activeElement,grid.querySelector('button'));
 const minimize=d.getElementById('minimizeMarathonPhotos');
 minimize.click();
 assert.equal(dialog.dataset.size,'minimized');
 minimize.click();
 assert.equal(dialog.dataset.size,'');
 dialog.close();
 assert.equal(frame.hasAttribute('src'),false);
});

test('a Part 1 playback error offers its direct link and only a completed play advances', t => {
 const dom=page(),w=dom.window,d=w.document;
 t.after(()=>w.close());
 let callbacks;
 const loaded=[];
 w.YT={PlayerState:{ENDED:0,PLAYING:1},Player:function(_frame, options){
   callbacks=options.events;
   this.loadVideoById=id=>loaded.push(id);
 }};
 w.eval(fs.readFileSync('marathon-archive.js','utf8'));
 callbacks.onReady();
 callbacks.onError({data:150});
 assert.deepEqual(loaded,[]);
 const fallback=d.getElementById('marathonVideoFallback');
 assert.equal(fallback.hidden,false);
 assert.match(fallback.href,/JaDC38TFr8w/);
 callbacks.onStateChange({data:0});
 assert.deepEqual(loaded,[]);
 callbacks.onStateChange({data:1});
 callbacks.onStateChange({data:0});
 assert.deepEqual(loaded,['8z3DgoqAYqI']);
 assert.equal(fallback.hidden,true);
});
