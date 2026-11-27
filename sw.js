/* Script-telling service worker
   - 화면(HTML)은 네트워크 우선: 온라인이면 항상 최신 버전을 받고, 오프라인일 때만 캐시 사용
   - 아이콘·엑셀 리더 등 나머지는 캐시 우선 */
var CACHE = "script-telling-v10";
var SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];
var EXTRA = [
  "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"
];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return c.addAll(SHELL).then(function(){
        /* 외부 리소스는 실패해도 설치를 막지 않는다 */
        return Promise.all(EXTRA.map(function(u){
          return c.add(new Request(u, { mode: "no-cors" })).catch(function(){});
        }));
      });
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ return k === CACHE ? null : caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function isPage(req){
  if(req.mode === "navigate") return true;
  var u = new URL(req.url);
  return u.origin === self.location.origin && (/\/$/.test(u.pathname) || /\.html$/.test(u.pathname));
}

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;

  if(isPage(req)){
    /* 네트워크 우선 — 받아오면 캐시도 갱신 */
    e.respondWith(
      fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); }).catch(function(){});
        return res;
      }).catch(function(){
        return caches.match(req).then(function(hit){ return hit || caches.match("./index.html"); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); }).catch(function(){});
        return res;
      });
    })
  );
});
