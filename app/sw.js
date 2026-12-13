/* Landscape — service worker.
   Goal: the app shell loads instantly and works with no network, while every
   piece of *data* always goes straight to the network (never through the cache).

   Strategy per request kind:
     - navigation (the HTML document)  -> network first, cache fallback  (never stale shell)
     - same-origin static assets       -> cache first, revalidate in background (stale-while-revalidate)
     - sync API / cloud endpoints      -> passthrough, never cached
     - cross-origin (CDN SDK, fonts)   -> stale-while-revalidate runtime cache
*/
'use strict';

/* Bump this whenever the shell itself changes shape — a new asset in SHELL, a
   new icon. Activate deletes every cache whose name is not the current pair, so
   the bump is what forces a clean re-precache instead of relying on the
   network-first path to refresh each file one by one. */
var VERSION = 'ls-v10110-pixel-20261213274';
var BUILD = '2026-12-13.274-landscape';
var SHELL_CACHE = VERSION + '-shell';
var RUNTIME_CACHE = VERSION + '-runtime';
var IN_FLIGHT = {};

function validResponse(res, kind) {
  if (!res || !res.ok) return false;
  var ct = String(res.headers && res.headers.get('content-type') || '').toLowerCase();
  if (kind === 'html') return ct.indexOf('text/html') !== -1;
  if (kind === 'js') return ct.indexOf('javascript') !== -1 || ct.indexOf('ecmascript') !== -1;
  if (kind === 'css') return ct.indexOf('text/css') !== -1;
  if (kind === 'bin') return ct.indexOf('text/html') === -1;
  return true;
}

function cleanResponse(res) {
  if (!res || !res.redirected) return res;
  try {
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers
    });
  } catch (e) { return res; }
}

function fetchDeduped(cacheKey, req, kind) {
  if (IN_FLIGHT[cacheKey]) {
    return IN_FLIGHT[cacheKey].then(function (r) { return r.clone(); });
  }
  var p = fetch(accessRequest(req)).then(function (res) {
    var clean = cleanResponse(res);
    if (validResponse(clean, kind)) {
      var copy = clean.clone();
      caches.open(SHELL_CACHE).then(function (c) { c.put(cacheKey, copy); }).catch(function () {});
    }
    return clean;
  });
  IN_FLIGHT[cacheKey] = p;
  p.then(function () { delete IN_FLIGHT[cacheKey]; }, function () { delete IN_FLIGHT[cacheKey]; });
  return p.then(function (r) { return r.clone(); });
}

/* Pass-through request/URL helpers for standalone SW origins. */
function accessUrl(raw) {
  return String(raw || '');
}
function accessRequest(req) {
  return req;
}

/* A respondWith() promise that resolves to undefined kills the page with
   "FetchEvent respondWith(): Returned response is null" — seen on an iPad
   whose caches had been cleared while the network was unreachable. These
   two fallbacks guarantee the worker NEVER hands the browser nothing:
   documents get a real offline page (with a retry button), assets get an
   empty 504. */
function offlinePage() {
  return new Response('<!doctype html><html lang="en"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>Landscape · Offline</title>'
    + '<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;'
    + 'background:#08080c;color:#f4f1ea;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}'
    + '.box{max-width:380px;text-align:center;padding:24px;background:#111118;border:2px solid #f5a623;'
    + 'border-radius:0;box-shadow:4px 4px 0 #000}'
    + 'button{margin-top:16px;padding:10px 22px;border:2px solid #f5a623;border-radius:0;background:#f5a623;'
    + 'color:#08080c;font-size:14px;font-weight:700;cursor:pointer;box-shadow:2px 2px 0 #000}</style></head>'
    + '<body><div class="box"><h2 style="font-size:17px;margin:0 0 8px">Landscape is offline / 当前处于离线状态</h2>'
    + '<p style="opacity:.82;font-size:13px;line-height:1.65;margin:0">Your local study records remain safe on this device. / 本机学习数据安全无恙，恢复网络后点重试即可同步。</p>'
    + '<button type="button" onclick="location.reload()">Retry / 重试</button></div></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
function offlineAsset() {
  return new Response('', { status: 504, statusText: 'offline' });
}

/* Every cache read is scoped to THIS worker's two buckets. The global
   caches.match() searches every bucket on the origin, so a bucket left behind
   by an older build (activate has not run yet because this worker's successor
   is still waiting, or page code wrote into a stale bucket name) could answer
   with an old build's index.html or bundle: the app then "degraded" to an old
   version. Resolves to undefined on a miss, never rejects. */
function matchCurrent(key) {
  return caches.open(SHELL_CACHE).then(function (c) { return c.match(key); })
    .then(function (hit) {
      return hit || caches.open(RUNTIME_CACHE).then(function (c) { return c.match(key); });
    })
    .catch(function () { return undefined; });
}

/* The ?v= build a request asks for, or ''. */
function buildOf(url) {
  try { return new URL(url, self.location.href).searchParams.get('v') || ''; } catch (e) { return ''; }
}

/* The unversioned copy of a versioned asset carries the build it came from,
   so an offline fallback can never pair one build's index.html with another
   build's bundle. */
function tagBuild(res, build) {
  try {
    var headers = new Headers(res.headers);
    headers.set('X-SP-Build', build);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: headers });
  } catch (e) { return null; }
}
function sameBuild(hit, build) {
  return !!(hit && build && hit.headers && hit.headers.get('X-SP-Build') === build);
}

/* Store one shell file, without letting one slow or failed file block the
   rest. Versioned URLs are stored under both keys, like the fetch handler. */
function precacheOne(cache, rel) {
  var abs = new URL(rel, self.location.href);
  var build = abs.searchParams.get('v') || '';
  var kind = /\.js$/i.test(abs.pathname) ? 'js' : /\.css$/i.test(abs.pathname) ? 'css' :
    /\.html?$/i.test(abs.pathname) || /\/$/.test(abs.pathname) ? 'html' : 'bin';
  var timer = null;
  var timeout = new Promise(function (resolve) { timer = setTimeout(resolve, 20000); });
  var work = fetch(accessUrl(abs.href), build ? {} : { cache: 'no-cache' }).then(function (res) {
    var clean = cleanResponse(res);
    if (!validResponse(clean, kind)) return null;
    if (!build) return cache.put(abs.href, clean);
    var tagged = tagBuild(clean.clone(), build);
    return Promise.all([
      cache.put(abs.href, clean),
      tagged ? cache.put(abs.origin + abs.pathname, tagged) : null
    ]);
  }).catch(function () { /* offline or missing: the fetch handler fills it later */ });
  return Promise.race([work, timeout]).then(function () { clearTimeout(timer); });
}

var SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'dist/v10.css',
  'dist/notes-desk.css',
  'dist/nlp.js',
  'dist/notes-desk.js',
  'dist/compute-worker.js',
  'dist/core.js',
  'dist/study.js',
  'folio/folio-bundle.js',
  'folio/galaxy.html',
  'folio/sprites/pip-walk.png',
  'folio/sprites/pip-portrait.png',
  'folio/sprites/milo-walk.png',
  'folio/sprites/milo-portrait.png',
  'folio/sprites/nori-walk.png',
  'folio/sprites/nori-portrait.png',
  'folio/sprites/mayor-walk.png',
  'folio/sprites/mayor-portrait.png',
  'fonts/atkinson-hyperlegible-next.woff2',
  'fonts/atkinson-hyperlegible-mono.woff2',
  'fonts/pixelify-sans.woff2',
  'fonts/silkscreen-400.woff2',
  'fonts/silkscreen-700.woff2',
  'fonts/pixel-zh.woff2',
  'js/vendor/pdf.min.js',
  'js/vendor/pdf.worker.js',
  'icons/icon.svg',
  'icons/favicon.svg',
  'icons/icon-192.png'
];

/* Endpoints that must always hit the live network. */
function isLiveOnly(url, req) {
  var p = url.pathname;
  if (url.origin !== self.location.origin) return true;             // CDN / API hosts
  /* Update checks must fetch the newest stamp, but the build.js EXECUTED by the
     cached shell must remain that shell's own version. Otherwise old code and a
     new stamp combine into a false "already current" state. */
  if (/\/build\.js$/.test(p) && (!req || req.destination !== 'script')) return true;
  if (/\/version\.json$/.test(p)) return true;
  return /\/api\//.test(p) || /\/rest\/v1\//.test(p) || /\/auth\/v1\//.test(p) ||
         /\/storage\/v1\//.test(p) || /\/realtime\//.test(p) || /\/functions\/v1\//.test(p);
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(function (cache) {
      /* Install only the tiny root HTML document synchronously so activation
         completes in <0.5s even on throttled cloud proxies — NEVER fire 34
         simultaneous no-cache downloads that starve Notes Galaxy and Sync!
         Every ?v= shell script, stylesheet, and Notes Galaxy asset is stored
         into SHELL_CACHE cleanly on first fetch or sequential idle warm-up. */
      return fetch(accessUrl('index.html'), { cache: 'no-cache' }).then(function (res) {
        var clean = cleanResponse(res);
        if (!validResponse(clean, 'html')) return null;
        return clean.clone().text().then(function (html) {
          return cache.put('index.html', clean).then(function () { return html; });
        });
      }).catch(function () { return null; /* offline install — keep going */ }).then(function (html) {
        /* The files this index.html boots from, with their exact ?v= stamps,
           are what an offline launch needs. Without them, the first launch
           after Update now (which runs without a worker) had no bundle in the
           cache, and an offline start showed nothing. One file at a time, so
           this never competes with the page the way 34 parallel downloads
           did; the browser HTTP cache answers most of them. */
        var refs = [];
        String(html || '').replace(/(?:src|href)=["']((?:js|css|dist)\/[^"'?#]+\?v=[^"'#]+)["']/g, function (m, rel) {
          rel = rel.replace(/&amp;/g, '&');
          if (refs.indexOf(rel) < 0) refs.push(rel);
          return m;
        });
        /* Plus the Notes bundle the shell loads with the same stamp, and the
           small manifest/icon files. The individual js/*.js sources stay out:
           the bundle already contains them. Notes Galaxy assets keep their
           own warm-up. */
        var stamp = '';
        refs.some(function (r) { stamp = buildOf(r); return !!stamp; });
        if (stamp) {
          refs.push('dist/study.js?v=' + encodeURIComponent(stamp));
          refs.push('dist/nlp.js?v=' + encodeURIComponent(stamp));
          refs.push('dist/notes-desk.js?v=' + encodeURIComponent(stamp));
          refs.push('dist/compute-worker.js?v=' + encodeURIComponent(stamp));
          refs.push('dist/notes-desk.css?v=' + encodeURIComponent(stamp));
          refs.push('folio/folio-bundle.js?v=' + encodeURIComponent(stamp));
          refs.push('folio/galaxy.html');
        }
        var rest = SHELL.filter(function (rel) {
          return rel === 'manifest.webmanifest' || /^(?:icons|fonts)\//.test(rel);
        });
        var chain = Promise.resolve();
        refs.concat(rest).forEach(function (rel) {
          chain = chain.then(function () { return precacheOne(cache, rel); });
        });
        return chain;
      });
    }).then(function () {
      /* Only auto-skipWaiting on initial cold installs so live open tabs keep their active shell & lazy chunks. */
      return self.clients.matchAll({ type: 'window', includeUncontrolled: false }).then(function (list) {
        if (!list || list.length === 0) return self.skipWaiting();
      });
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== SHELL_CACHE && k !== RUNTIME_CACHE) return caches.delete(k);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) event.ports[0].postMessage({ version: VERSION });
  if (data.type === 'CLEAR_CACHE') {
    event.waitUntil(caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return caches.delete(k); }));
    }));
  }
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;                       // never touch writes
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  /* 1. Data + auth + streaming endpoints: straight to the network. */
  if (isLiveOnly(url, req)) {
    /* API calls already carry access parameters from sync.js. Build/version
       files can also be script requests, so authorise those here as well. */
    if (url.origin === self.location.origin && !/\/(?:build\.js|version\.json)$/.test(url.pathname)) return;
    event.respondWith(fetch(accessRequest(req)).catch(function () {
      return new Response(JSON.stringify({ offline: true }), {
        status: 503, headers: { 'Content-Type': 'application/json' }
      });
    }));
    return;
  }

  /* 2. The document: CACHE FIRST, on purpose.
     This used to be network-first "so a new build is picked up immediately" —
     which is exactly the behaviour the update dialog exists to prevent. Every
     launch silently replaced the running app, so the prompt could only ever
     arrive after the fact, and a device could end up running new HTML against
     old scripts. The installed shell is the source of truth now; it changes
     only when the user taps Update now, which clears the caches and reloads.
     A first visit (nothing cached yet) still fetches and stores. */
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1) {
    /* Only the PLANNER shell is cache-first. This used to answer EVERY
       navigation with the cached index.html, so /folio/index.html loaded the
       planner instead of Folio — the extension looked like it never shipped.
       Any other document goes to the network first, with cache as the
       offline fallback. */
    if (url.pathname !== '/' && url.pathname !== '/index.html') {
      /* Serve precached folio/galaxy.html cache-first for this exact SW VERSION
         so Notes opens instantaneously (<100ms) instead of stalling on throttled
         gateways. Every version bump wipes SHELL_CACHE cleanly. */
      if (/\/folio\/galaxy\.html$/.test(url.pathname)) {
        event.respondWith(
          caches.open(SHELL_CACHE).then(function (cache) {
            return cache.match('folio/galaxy.html').then(function (hit) {
              if (hit && validResponse(hit, 'html')) return hit;
              return fetchDeduped('folio/galaxy.html', req, 'html');
            });
          }).catch(function () {
            return matchCurrent('folio/galaxy.html').then(function (hit) {
              return (hit && validResponse(hit, 'html')) ? hit : offlinePage();
            });
          })
        );
        return;
      }
      var cachedDoc = function () {
        return matchCurrent(req).then(function (hit) {
          return hit || matchCurrent(url.origin + url.pathname);
        });
      };
      var network = fetch(accessRequest(req)).then(function (res) {
        var clean = cleanResponse(res);
        /* Never store an error page as the offline copy of a document. */
        if (clean && clean.ok) {
          var copy = clean.clone();
          caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
          return clean;
        }
        /* A 5xx or 404 while the host is deploying: the cached copy is better
           than the error page. Without one, show what the server sent. */
        return cachedDoc().then(function (hit) { return hit || clean; }, function () { return clean; });
      });
      event.respondWith(new Promise(function (resolve) {
        var settled = false;
        var slow = null;
        function finish(r) { if (!settled) { settled = true; clearTimeout(slow); resolve(r); } }
        /* A connection that is up but passes no data would otherwise wait for
           the browser's own navigation timeout. After 4 s, use the cached copy
           if there is one; the network answer still updates the cache. */
        slow = setTimeout(function () {
          cachedDoc().then(function (hit) { if (hit) finish(hit); }, function () {});
        }, 4000);
        network.then(finish, function () {
          cachedDoc().then(function (hit) { finish(hit || offlinePage()); },
                           function () { finish(offlinePage()); });
        });
      }));
      return;
    }
    /* An explicit ?u= update reload must NEVER be answered from an old cache bucket. */
    if (url.searchParams.has('u')) {
      event.respondWith(
        fetch(accessRequest(req), { cache: 'no-store' }).then(function (res) {
          var clean = cleanResponse(res);
          if (validResponse(clean, 'html')) {
            var copy = clean.clone();
            copy.clone().text().then(function (html) {
              if (html.indexOf(BUILD) !== -1) {
                caches.open(SHELL_CACHE).then(function (c) { c.put('index.html', copy); }).catch(function () {});
              }
            }).catch(function () {});
          }
          return clean;
        }).catch(function () {
          return caches.open(SHELL_CACHE).then(function (c) { return c.match('index.html'); })
            .then(function (hit) { return hit || offlinePage(); });
        })
      );
      return;
    }
    /* Network-first for root navigation with a fast 1.8s timeout fallback to
       the current SHELL_CACHE so mobile PWAs never revert to or get trapped on
       an ancient cached shell when online, while staying instant offline. */
    var rootFallback = function () {
      return caches.open(SHELL_CACHE).then(function (cache) {
        return cache.match('index.html');
      }).then(function (hit) {
        return hit || matchCurrent(req).then(function (h) { return h || matchCurrent('index.html'); });
      }).then(function (hit) {
        return hit || offlinePage();
      });
    };
    event.respondWith(new Promise(function (resolve) {
      var settled = false;
      var slow = setTimeout(function () {
        caches.open(SHELL_CACHE).then(function (c) { return c.match('index.html'); }).then(function (hit) {
          if (!settled && hit && validResponse(hit, 'html')) { settled = true; resolve(hit); }
        }).catch(function () {});
      }, 1800);
      fetch(accessRequest(req), { cache: 'no-cache' }).then(function (res) {
        var clean = cleanResponse(res);
        if (validResponse(clean, 'html')) {
          var copy = clean.clone();
          copy.clone().text().then(function (html) {
            if (html.indexOf(BUILD) !== -1) {
              caches.open(SHELL_CACHE).then(function (c) { c.put('index.html', copy); }).catch(function () {});
            }
          }).catch(function () {});
          if (!settled) { settled = true; clearTimeout(slow); resolve(clean); }
        } else if (!settled) {
          settled = true; clearTimeout(slow); rootFallback().then(resolve);
        }
      }).catch(function () {
        if (!settled) { settled = true; clearTimeout(slow); rootFallback().then(resolve); }
      });
    }));
    return;
  }

  /* 3. Our own JS / CSS / icons.
     Two different cases, and the difference is the ?v= build stamp:

       versioned   cache first. The URL changes when the build changes, so a
                   cached copy can never be the wrong build — and this is what
                   makes the second load of the app effectively instant.
       unversioned network first, cache as the offline fallback. */
  if (url.origin === self.location.origin) {
    if (/[?&]v=/.test(url.search)) {
      var assetKind = /\.js$/i.test(url.pathname) ? 'js' : (/\.css$/i.test(url.pathname) ? 'css' : 'any');
      event.respondWith(
        caches.open(SHELL_CACHE).then(function (cache) {
          return cache.match(req).then(function (hit) {
            if (hit && validResponse(hit, assetKind)) return hit;
            var wantBuild = buildOf(req.url);
            return fetch(accessRequest(req)).then(function (res) {
              if (validResponse(res, assetKind)) {
                var copy1 = res.clone();
                var copy2 = tagBuild(res.clone(), wantBuild);
                cache.put(req, copy1).catch(function () {});
                if (copy2) cache.put(url.origin + url.pathname, copy2).catch(function () {});
              }
              return res;
            }).catch(function () {
              /* Offline. The unversioned copy is used only when it is the
                 same build this page asked for: a different build's bundle
                 under a newer (or older) index.html is how a device ends up
                 running mixed or old code. */
              return matchCurrent(url.origin + url.pathname).then(function (h2) {
                return (sameBuild(h2, wantBuild) && validResponse(h2, assetKind))
                  ? h2 : new Response('', { status: 504, statusText: 'offline' });
              });
            });
          });
        })
      );
      return;
    }
    event.respondWith(
      fetch(accessRequest(req)).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(SHELL_CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () {
        /* Offline. The assets are precached WITHOUT the ?v= build stamp, so
           fall back to the unversioned entry before giving up — otherwise
           cache-busting would silently cost us offline support. */
        return matchCurrent(req).then(function (hit) {
          if (hit) return hit;
          return matchCurrent(url.origin + url.pathname);
        }).then(function (hit) {
          return hit || new Response('', { status: 504, statusText: 'offline' });
        });
      })
    );
    return;
  }

  /* 4. Cross-origin (the CDN SDK): cache first, refresh behind. */
  event.respondWith(
    matchCurrent(req).then(function (hit) {
      var network = fetch(accessRequest(req)).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) {
          var copy = res.clone();
          caches.open(RUNTIME_CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      }).catch(function () { return hit || offlineAsset(); });
      return hit || network;
    })
  );
});
