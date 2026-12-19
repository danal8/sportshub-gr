const CACHE='sportshub-shell-v100';
const ASSETS=[
 './',
 './index.html',
 './styles.css?v=99',
 './manifest.webmanifest',
 './icon-192.png',
 './icon-512.png',
 './badges/catalog.json',
 './app.js?v=100',
 './postseason.js?v=96',
 './result-reconciliation.js?v=96',
 './team-aliases.js?v=77',
 './results.js?v=77',
 './postseason-view.js?v=97',
 './core.js?v=93',
 './team-display.js?v=77',
 './live-scores.js?v=96',
 './flashscore.js?v=96',
 './core.js?v=77',
 './volley-scores.js?v=77',
 './direct.js?v=77',
 './football-leagues.js?v=96',
 './badges.js?v=77',
 './national-flags.js',
 './standings-health.js?v=96',
 './source-status.js?v=77',
 './scoreboard.js?v=77',
 './feeds.js?v=77',
 './national-teams.js?v=82',
 './live-scores.js?v=77',
 './gbl-scores.js?v=77',
 './core.js?v=92',
 './direct.js?v=96',
 './volley-standings.js',
 './standings-table.js?v=99',
 './match-standings.js?v=99',
 './detail-data.js?v=99',
 './football-events.js?v=99',
 './data.js?v=77',
 './nba.js?v=91',
 './standings-health.js?v=91',
 './tv-meta.js?v=92',
 './tv-guide.js?v=92',
 './daily-schedule.js?v=77',
 './my-teams.js?v=77',
 './team-aliases.js',
 './core.js',
 './preference-storage.js?v=77',
 './fixture-favorites.js?v=77',
 './result-reconciliation.js?v=77',
 './highlights.js?v=77',
 './team-view.js?v=77',
 './tv-details.js?v=92',
 './live-scores.js?v=92',
 './providers.js?v=77',
 './verified-fixtures.js',
 './competition-order.js?v=77',
 './badges.js?v=86',
 './gestures.js?v=77',
 './icons.js?v=77',
 './schedule.js?v=96',
 './tv.js?v=89',
 './tv-meta.js?v=77',
 './providers.js?v=96',
 './data.js?v=96',
 './detail-panels.js?v=99',
 './event-timeline.js?v=99',
];
const ASSET_URLS=new Set(ASSETS);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sportshub-shell-')&&k!==CACHE).map(k=>caches.delete(k)))),self.clients.claim()])));
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin)return;const relative=u.pathname.slice(new URL(self.registration.scope).pathname.length);if(/^badges\/[a-f0-9]{24}\.(png|jpg|svg|webp|gif)$/.test(relative)){event.respondWith(caches.match(event.request).then(old=>old||fetch(event.request).then(async r=>{if(r.ok){const cache=await caches.open(CACHE);await cache.put(event.request,r.clone());}return r;})));return;}
 if(relative&& !ASSETS.some(a=>a.split('?')[0]==='./'+relative))return;
 // Versioned shell assets are immutable for this release. Data and HTML still refresh.
 if(u.searchParams.has('v')&&ASSET_URLS.has('./'+relative+u.search)){event.respondWith(caches.match(event.request).then(old=>old||fetch(event.request)));return;}
 // No authentication responses, API results, or external pages enter the shell cache.
 event.respondWith(fetch(event.request).then(async r=>{if(r.ok&&r.type!=='opaqueredirect'&&!r.redirected){const type=r.headers.get('content-type')||'';if(event.request.mode!=='navigate'||type.includes('text/html')){const cache=await caches.open(CACHE);await cache.put(event.request,r.clone());}}return r;}).catch(async()=>await caches.match(event.request)|| (event.request.mode==='navigate'?await caches.match('./index.html'):Response.error())));
});



