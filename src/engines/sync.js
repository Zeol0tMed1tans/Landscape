/* Landscape — sync engine
 *
 * Local writes are never blocked by the network. Each edit is stamped with a
 * monotonic revision and queued; a background flusher uploads the queue and a
 * puller merges remote revisions in. Merge is last-write-wins on `_rev`, which
 * is a Lamport clock, so no clock skew between devices can lose an edit.
 *
 * Two transports are supported and share the same merge logic:
 *   cloud  — the WorkBuddy managed backend
 *   relay  — a self-hosted HTTP/SSE relay addressed by a sync code
 */
import { Store } from './store.js';
import { U } from './util.js';
const global = globalThis;
  var LS_CFG = 'landscape.cloudcfg.v1';

  var POLL_ACTIVE = 500;
  var POLL_IDLE = 5000;
  var BATCH = 200;
  /* The current pairing-code shape: three groups of four lower-case letters.
     Kept here as well as on the relay so the client can recognise a code that
     still needs migrating without a round trip. */
  var CODE_RE = /^[a-z]{4}-[a-z]{4}-[a-z]{4}$/;

  var state = {
    transport: 'off',
    phase: 'off',          // off | idle | syncing | error
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    pending: 0,
    lastSync: 0,
    lastError: '',
    email: '',
    code: '',
    devices: [],
    deviceCount: 0,
    deviceLimit: 20,
    deviceId: '',
    roomCreated: '',
    started: false
  };

  var cfg = null;
  var cloud = null;
  var sdkPromise = null;
  var pollTimer = null;
  var flushTimer = null;
  var esStop = null;       // closes the live EventSource subscription
  var backoff = 0;
  var busySince = 0;
  var lastNetAt = 0;       // last time a sync request started or settled
  var pushFails = 0;       // consecutive failed uploads
  var pushRetryAt = 0;     // background uploads wait until this time
  var listeners = [];
  var busy = false;
  var streamQueued = false;
  var flushQueued = false;
  var urgentBusy = false;
  var uploadChain = Promise.resolve();

  function emit() {
    var snap = Object.assign({}, state);
    listeners.forEach(function (fn) { try { fn(snap); } catch (e) { console.error(e); } });
  }

  function loadCfg() {
    try {
      var raw = localStorage.getItem(LS_CFG);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function saveCfg(c) {
    cfg = c;
    try {
      if (c) localStorage.setItem(LS_CFG, JSON.stringify(c));
      else localStorage.removeItem(LS_CFG);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* SDK loading (cloud transport)                                       */
  /* ------------------------------------------------------------------ */
  /* The cloud transport is retired. Its SDK was fetched at runtime from a CDN
     under a floating `@dev` tag with no integrity check, so any bad or hostile
     publish would have run inside the app's origin. Nothing in the app uses
     cloud mode: a legacy cloud config is cleared in SYNC.init and no script is
     ever injected. A page that already provides the SDK itself still works. */
  function loadSdk() {
    if (sdkPromise) return sdkPromise;
    sdkPromise = (global.WorkBuddyCloud && global.WorkBuddyCloud.createWorkBuddyCloud)
      ? Promise.resolve(global.WorkBuddyCloud)
      : Promise.reject(new Error('cloud sync is no longer available'));
    sdkPromise.catch(function () {});
    return sdkPromise;
  }

  function cloudClient() {
    if (cloud) return Promise.resolve(cloud);
    return loadSdk().then(function (WB) {
      cloud = WB.createWorkBuddyCloud({
        endpoint: cfg.endpoint,
        publishableKey: cfg.publishableKey
      });
      return cloud;
    });
  }

  /* ------------------------------------------------------------------ */
  /* Transports                                                          */
  /* ------------------------------------------------------------------ */
  var cloudTransport = {
    name: 'cloud',
    signInPassword: function (email, password) {
      return cloudClient().then(function (c) {
        return c.auth.signInWithPassword({ email: email, password: password });
      }).then(function (r) {
        if (r.error) throw r.error;
        state.email = email;
        return r.data;
      });
    },
    sendOtp: function (email) {
      return cloudClient().then(function (c) { return c.auth.sendOtp({ email: email }); })
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    verifyOtp: function (email, verificationId, isExistingUser, token, password) {
      return cloudClient().then(function (c) {
        return c.auth.verifyOtp({
          email: email, verificationId: verificationId, isExistingUser: isExistingUser,
          token: token, password: isExistingUser ? undefined : password
        });
      }).then(function (r) { if (r.error) throw r.error; state.email = email; return r.data; });
    },
    resetPassword: function (email) {
      return cloudClient().then(function (c) { return c.auth.resetPasswordForEmail(email); })
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    updatePassword: function (nonce, password) {
      return cloudClient().then(function (c) { return c.auth.getSession(); }).then(function () {
        return null;
      });
    },
    changePassword: function (oldPassword, newPassword) {
      return cloudClient().then(function (c) {
        return c.auth.resetPasswordForOld({ oldPassword: oldPassword, newPassword: newPassword });
      }).then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    session: function () {
      return cloudClient().then(function (c) { return c.auth.getSession(); })
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    signOut: function () {
      return cloudClient().then(function (c) { return c.auth.signOut(); })
        .then(function () { state.email = ''; });
    },
    push: function (rows) {
      return cloudClient().then(function (c) {
        return c.database.from('sp_records').upsert(rows, { onConflict: 'owner_id,collection,record_id' });
      }).then(function (r) {
        if (r.error) throw r.error;
        return true;
      });
    },
    pull: function (since) {
      return cloudClient().then(function (c) {
        return c.database.from('sp_records')
          .select('seq,collection,record_id,rev,deleted,payload,updated_at')
          .gt('seq', since)
          .order('seq', { ascending: true })
          .limit(BATCH);
      }).then(function (r) {
        if (r.error) throw r.error;
        var rows = r.data || [];
        var cursor = rows.length ? rows[rows.length - 1].seq : since;
        return { rows: rows, cursor: cursor };
      });
    },
    subscribe: function () { return null; }   // polling only
  };

  var relayTransport = {
    name: 'relay',
    base: function () { return String(cfg.relayUrl || '').replace(/\/+$/, ''); },
    token: function () { return activeCode(); },
    signIn: function (code) {
      return timedFetch(relayTransport.base() + '/api/sync/handshake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code,
          device: Store.meta().deviceName,
          deviceId: Store.deviceId()
        })
      }).then(function (r) {
        if (!r.ok) {
          /* Carry the server's reason through: "code too short" is actionable
             in a way that "code rejected" is not, and "device limit" has its
             own explanation in the UI. */
          return r.json().then(function (j) {
            var e = new Error((j && j.error) || 'code rejected');
            e.code = (j && j.error) || 'code rejected';
            e.minLength = j && j.minLength;
            e.limit = j && j.limit;
            e.deviceCount = j && j.deviceCount;
            throw e;
          }, function () { throw new Error('code rejected'); });
        }
        return r.json();
      }).then(function (j) {
        /* The relay answers with the canonical code. If it differs, this
           device was holding an older code that has since been rekeyed —
           adopt the new one and keep the same room. */
        var canonical = (j && j.code) || code;
        state.code = canonical;
        state.devices = (j && j.devices) || [];
        state.deviceCount = (j && j.deviceCount) || state.devices.length;
        state.deviceLimit = (j && j.deviceLimit) || 20;
        state.deviceId = (j && j.deviceId) || Store.deviceId();
        state.roomCreated = (j && j.created) || '';
        if (canonical !== code) {
          savePair(canonical, relayTransport.base());
          saveCfg({ mode: 'relay', relayUrl: relayTransport.base(), code: canonical });
          try { Store.setMeta({ syncCode: canonical }); } catch (e) {}
        }
        emit();
        return j;
      });
    },
    signOut: function () { state.code = ''; return Promise.resolve(); },
    session: function () { return Promise.resolve(state.code ? { code: state.code } : null); },
    push: function (rows) {
      return timedFetch(relayTransport.base() + '/api/sync/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: relayTransport.token(), device: Store.meta().deviceName, rows: rows })
      }).then(function (r) {
        if (!r.ok) {
          var e = new Error('push failed ' + r.status);
          e.status = r.status;
          throw e;
        }
        return r.json().then(function (j) {
          /* An error reported in the body must not mark the rows as uploaded. */
          if (j && j.ok === false) {
            var bodyErr = new Error((j && j.error) || 'push rejected');
            bodyErr.status = r.status;
            throw bodyErr;
          }
          return j;
        });
      });
    },
    pull: function (since) {
      var url = relayTransport.base() + '/api/sync/pull?code=' + encodeURIComponent(relayTransport.token()) + '&since=' + since + '&limit=500';
      return timedFetch(url).then(function (r) {
        if (!r.ok) throw new Error('pull failed ' + r.status);
        return r.json();
      });
    },
    subscribe: function (onChange) {
      if (!global.EventSource) return null;
      /* Emergency tunnels and the native legacy-origin proxy can hold an SSE
         request open while starving a second device's ordinary requests. */
      if (/^https?:\/\/(?:[^/@]+\.)?(?:loca\.lt|lhr\.life|agentos-app\.run)(?::\d+)?\/?$/i.test(relayTransport.base())) return null;
      try {
        var url = relayTransport.base() + '/api/sync/stream?code=' + encodeURIComponent(relayTransport.token());
        /* Keep the EventSource local and hand back only a closer. Storing both
           in one variable lost the EventSource, so it was never closed and
           every re-subscribe leaked another open connection. */
        var source = new EventSource(withRelayQuery(url));
        source.addEventListener('changed', function () { onChange(); });
        source.onerror = function () { /* polling keeps working */ };
        return function () { try { source.close(); } catch (e) {} };
      } catch (e) { return null; }
    }
  };

  /* Every sync request gets a deadline.
     cycle() refuses to start while a previous cycle is "busy", and busy was
     only cleared when the fetch settled. One request that never settled — a
     flaky network, a half-open socket, a proxy that keeps the connection —
     therefore stopped sync for the rest of the session, with no error shown.
     Aborting after a few seconds turns that into an ordinary retry. */
  function timedFetch(url, opts, ms) {
    opts = opts || {};
    var ctl = global.AbortController ? new global.AbortController() : null;
    var timer = null;
    if (ctl) {
      opts.signal = ctl.signal;
      timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, ms || 15000);
    }
    lastNetAt = Date.now();
    var done = function () { lastNetAt = Date.now(); if (timer) { clearTimeout(timer); timer = null; } };
    /* The deadline also covers reading the body: a response that stalled
       after its headers used to hold sync up for the rest of the session. */
    return fetch(url, opts).then(function (r) {
      lastNetAt = Date.now();
      var wrap = function (name) {
        var orig = r[name];
        if (typeof orig !== 'function') return;
        r[name] = function () { return orig.call(r).then(function (v) { done(); return v; }, function (e) { done(); throw e; }); };
      };
      try { wrap('json'); wrap('text'); } catch (e) { done(); }
      return r;
    }, function (e) { done(); throw e; });
  }

  function transport() {
    if (!cfg) return null;
    if (cfg.mode === 'relay') return relayTransport;
    /* cloud mode is retired, see loadSdk */
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* Core sync cycle                                                     */
  /* ------------------------------------------------------------------ */
  function refreshPending() {
    state.pending = Store.dirty().length;
  }

  function toRow(entry) {
    var rec = entry.record;
    var payload = Object.assign({}, rec);
    delete payload._dirty;
    /* Device layout is deliberately local; all shared appearance fields and
       every planner/Notes record continue through the same outbox. */
    if (entry.collection === 'settings') delete payload.uiMode;
    return {
      collection: entry.collection,
      record_id: entry.id,
      rev: rec._rev || 0,
      device: rec._dev || Store.deviceId(),
      deleted: !!rec._del,
      payload: payload
    };
  }

  function mergeRows(rows) {
    var changedCols = {};
    rows.forEach(function (r) {
      if (!r || !r.collection || !r.record_id) return;
      /* V7: Folio records are first-class Store collections. Notes, reviews,
         timetable and homework therefore travel in the same sync transaction. */
      var rec = Object.assign({}, r.payload || {});
      rec.id = r.collection === 'settings' ? 'global' : r.record_id;
      rec._rev = Number(r.rev) || 0;
      rec._del = !!r.deleted;
      rec._dirty = false;
      if (Store.applyRemote(r.collection, r.record_id, rec)) changedCols[r.collection] = 1;
    });
    var cols = Object.keys(changedCols);
    /* No automatic subject merge after a pull: same-named subjects can be
       separate sections, and only Store.mergeSubjects (user-confirmed) moves
       references with a tombstone the other devices can follow. */
    return { changed: cols.length > 0, collections: cols };
  }

  function flush() {
    var t = transport();
    if (!t || !cfg) return Promise.resolve();
    if (!state.online) { refreshPending(); return Promise.resolve(); }
    var dirty = Store.dirty();
    if (!dirty.length) { refreshPending(); return Promise.resolve(); }

    var rows = dirty.map(toRow);
    var chunks = [];
    for (var i = 0; i < rows.length; i += BATCH) chunks.push(rows.slice(i, i + BATCH));

    var dirtyByKey = {};
    dirty.forEach(function (d) {
      var k = d.collection + '\u0000' + d.id;
      if (!dirtyByKey[k]) dirtyByKey[k] = d;
    });
    function markSent(chunk) {
      chunk.forEach(function (r) {
        var src = dirtyByKey[r.collection + '\u0000' + r.record_id];
        if (src && (src.record._rev || 0) === r.rev) Store.markClean(r.collection, r.record_id, r.rev);
      });
    }
    /* A batch the relay refuses as too large is split until it fits; a row
       that is still refused on its own stays dirty and is retried later. */
    function pushChunk(chunk) {
      return t.push(chunk).then(function () { markSent(chunk); }, function (err) {
        if (err && err.status === 413 && chunk.length > 1) {
          var half = Math.ceil(chunk.length / 2);
          var firstErr = null;
          return pushChunk(chunk.slice(0, half)).catch(function (e) { firstErr = e; })
            .then(function () { return pushChunk(chunk.slice(half)); })
            .then(function () { if (firstErr) throw firstErr; });
        }
        throw err;
      });
    }
    /* One failing batch no longer stops the batches after it. The first error
       is still reported once every batch has had its turn. */
    function sendChunks() {
      var chain = Promise.resolve();
      var firstErr = null;
      chunks.forEach(function (chunk) {
        chain = chain.then(function () {
          return pushChunk(chunk).catch(function (e) { if (!firstErr) firstErr = e; });
        });
      });
      return chain.then(function () { if (firstErr) throw firstErr; });
    }
    /* A slow create may still be in flight when the user deletes the record.
       Serialize uploads (but not pulls) so the delete can never overtake it.
       Failures back off exponentially (1 s doubling to 60 s, with jitter) so
       background rounds stop resending the whole outbox twice a second. */
    var queued = uploadChain.then(sendChunks, sendChunks).then(function () {
      pushFails = 0;
      pushRetryAt = 0;
    }, function (err) {
      pushFails = Math.min(pushFails + 1, 16);
      var wait = Math.min(60000, 1000 * Math.pow(2, pushFails - 1));
      pushRetryAt = Date.now() + Math.round(wait * (0.75 + Math.random() * 0.5));
      throw err;
    });
    uploadChain = queued.catch(function () { /* the next edit may still retry */ });
    return queued;
  }

  /* Queue the complete dataset without claiming that old content was just
     edited. Revisions belong to real user changes; pairing and recovery only
     fill gaps on the relay. */
  function markAllDirty() {
    Store.records().forEach(function (e) {
      Store.markDirty(e.collection, e.id, { preserveRevision: true });
    });
    Store.markDirty('settings', 'global', { preserveRevision: true });
    refreshPending();
    emit();
  }

  function pullOnce() {
    var t = transport();
    if (!t || !cfg) return Promise.resolve({ changed: false, truncated: false, hasMore: false });
    return t.pull(Store.cursor()).then(function (res) {
      if (!res) return { changed: false, truncated: false, hasMore: false };
      if (res.reset === true) return { changed: false, truncated: true, hasMore: false };
      var logLen = Number(res.logLength);
      if (res.reset === undefined && !isNaN(logLen) && Store.cursor() > logLen) {
        return { changed: false, truncated: true, hasMore: false };
      }
      var rows = res.rows || [];
      var merged = mergeRows(rows);
      var changed = merged.changed;
      var lastSeq = rows.length ? Number(rows[rows.length - 1].seq) || 0 : 0;
      var reported = Number(res.cursor);
      var next = isNaN(reported) ? Store.cursor() : reported;
      var batchSize = cfg.mode === 'relay' ? 500 : BATCH;
      var hasMore = res.hasMore === true;
      /* Older relays returned the room's final cursor with a partial page.
         Advance only past rows actually merged, otherwise large note libraries
         silently skip every record after the first 500. */
      if (rows.length && lastSeq && next > lastSeq && (hasMore || rows.length >= batchSize)) {
        next = lastSeq;
        hasMore = true;
      }
      if (next > Store.cursor()) Store.setCursor(next);
      if (changed) {
        Store.flush();
        Store.emit({ type: 'remote', collections: merged.collections });
      }
      return { changed: changed, truncated: false, hasMore: hasMore };
    });
  }

  function pullAll() {
    var rounds = 0;
    var anyChanged = false;
    function nextPage() {
      if (++rounds > 10000) return Promise.reject(new Error('sync pagination did not converge'));
      return pullOnce().then(function (r) {
        if (r && r.truncated) { Store.setCursor(0); return nextPage(); }
        anyChanged = anyChanged || !!(r && r.changed);
        return r && r.hasMore ? nextPage() : { changed: anyChanged, truncated: false, hasMore: false };
      });
    }
    return nextPage();
  }

  /* First learn what the room already holds, then offer our missing rows with
     their original revisions. This preserves offline edits and prevents a
     freshly opened device from overwriting newer settings or records. */
  function reconcileRoom(info) {
    if (info && Number(info.cursor) < Store.cursor()) Store.setCursor(0);
    return pullAll().then(function () {
      markAllDirty();
      return flush();
    }).then(function () { return pullAll(); });
  }

  var activeCycle = null;
  function cycle(reason) {
    if (busy || !cfg) {
      if (busy && (reason === 'stream' || reason === 'stream-queued')) streamQueued = true;
      if (busy && (reason === 'change' || reason === 'sweep' || reason === 'change-queued')) flushQueued = true;
      /* Manual sync, pairing and recovery must not report success while an
         earlier request still owns the queue. Wait, then run the requested
         round for real. Background polls simply join the active round. */
      var mustRun = ['manual', 'restore', 'full', 'recover', 'pair', 'signin', 'push-all', 'online', 'stream-recovery'];
      if (busy && activeCycle && mustRun.indexOf(reason) >= 0) {
        return activeCycle.then(function () { return cycle(reason); });
      }
      return activeCycle || Promise.resolve({ ok: false, reason: reason, error: 'not configured', pending: state.pending });
    }
    var t = transport();
    if (!t) return Promise.resolve({ ok: false, reason: reason, error: 'not configured', pending: state.pending });
    busy = true;
    busySince = Date.now();
    state.phase = 'syncing';
    emit();

    var work;
    if (reason === 'recover') {
      /* Recovery is read-first and read-only. In particular, do not flush an
         empty device's factory settings into a populated room before its real
         records have had a chance to arrive. Local outbox entries stay local;
         the ordinary change queue can upload them after recovery. */
      try { Store.snapshot('pre-recovery'); } catch (e) {}
      Store.setCursor(0);
      work = pullAll();
    } else if (reason === 'stream-recovery') {
      work = reconcileRoom();
    } else {
      /* An upload that keeps failing must not stop incoming changes: pull
         anyway, then report the upload error so the cycle still backs off.
         Background rounds skip the upload while it is backing off. */
      var pushErr = null;
      var background = ['poll', 'sweep', 'burst', 'stream', 'stream-queued', 'visible', 'focus'];
      var pushStep = (pushRetryAt && Date.now() < pushRetryAt && background.indexOf(reason) >= 0)
        ? Promise.resolve()
        : flush().catch(function (e) { pushErr = e; });
      work = pushStep.then(function () { return pullOnce(); }).then(function (r) {
        if (r && r.truncated) { Store.setCursor(0); return reconcileRoom(); }
        return r;
      }).then(function (r) {
        if (pushErr) throw pushErr;
        return r;
      });
    }
    activeCycle = work.then(function () {
        state.phase = 'idle';
        state.lastError = '';
        state.lastSync = Date.now();
        backoff = 0;
        Store.setMeta({ lastSync: state.lastSync, email: state.email, syncEnabled: true });
        refreshPending();
        emit();
        return { ok: true, reason: reason, pending: state.pending, lastSync: state.lastSync };
      })
      .catch(function (err) {
        state.phase = 'error';
        state.lastError = friendlyError(err);
        backoff = Math.min(backoff + 1, 3);
        refreshPending();
        emit();
        if (cfg && cfg.mode === 'relay') recoverRelay();
        return { ok: false, reason: reason, error: state.lastError, pending: state.pending };
      })
      .then(function (result) {
        busy = false;
        busySince = 0;
        schedulePoll();
        if (flushQueued) {
          flushQueued = false;
          return cycle('change-queued');
        } else if (streamQueued) {
          streamQueued = false;
          return cycle('stream-queued');
        }
        return result;
      });
    return activeCycle;
  }

  function friendlyError(err) {
    if (!err) return 'Unknown error';
    if (!navigator.onLine) return 'offline';
    var m = err.message || err.error_description || err.msg || String(err);
    if (/failed to fetch|networkerror|load failed/i.test(m)) return 'network';
    /* A captive portal or gateway page answers with HTML instead of JSON. */
    if (err.name === 'SyntaxError' || /is not valid json|unexpected token|json\.parse/i.test(m)) return 'network';
    if (err.name === 'AbortError' || /aborted/i.test(m)) return 'timed out';
    return m;
  }

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (!cfg) return;
    var activeDelay = POLL_ACTIVE;
    if (cfg && cfg.mode === 'relay' && /(?:loca\.lt|lhr\.life|agentos-app\.run)/i.test(relayTransport.base())) activeDelay = 200;
    var delay = (document.hidden ? POLL_IDLE : activeDelay) * Math.pow(1.6, backoff);
    pollTimer = setTimeout(function () {
      /* Standby is temporary. Once the primary answers again, move the whole
         session back and merge both sides before resuming ordinary polling. */
      if (cfg && cfg.mode === 'relay' && SYNC.KNOWN_RELAYS &&
          relayTransport.base() === SYNC.KNOWN_RELAYS[1]) {
        recoverRelay(SYNC.KNOWN_RELAYS[0]);
      }
      /* Belt and braces: if a cycle somehow never finished, free the lock
         rather than staying silent for the rest of the session. */
      /* Measured from the last request activity, not the start of the round:
         a long paginated recovery is busy, not stuck. Every request aborts
         after 15 s, so 20 s of silence means nothing is in flight. */
      if (busy && busySince && Date.now() - Math.max(busySince, lastNetAt) > 20000) {
        busy = false;
        /* A request that never settles (no AbortController in an old WebView)
           would also hold every later upload behind it. Start a new queue. */
        uploadChain = Promise.resolve();
        state.phase = 'error';
        state.lastError = 'timed out';
        emit();
      }
      cycle('poll');
    }, delay);
  }

  /* Relay writes are revision-idempotent, so a small local edit may upload
     while an earlier pull is still in flight. This is what keeps a rapid
     create/delete sequence below one second on a high-latency network. */
  function urgentFlush() {
    if (urgentBusy || !cfg || cfg.mode !== 'relay' || !state.online) return;
    urgentBusy = true;
    flush().catch(function (err) {
      state.lastError = friendlyError(err); emit();
    }).then(function () {
      urgentBusy = false;
      refreshPending(); emit(); schedulePoll();
      if (Store.dirty().length) scheduleFlush();
    });
  }

  function scheduleFlush() {
    clearTimeout(flushTimer);
    flushTimer = setTimeout(function () {
      refreshPending();
      emit();
      if (busy && cfg && cfg.mode === 'relay') urgentFlush();
      else cycle('change');
    }, 30);
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                          */
  /* ------------------------------------------------------------------ */
  export const SYNC = {};

  /* Optional per-relay query parameters; empty by default in standalone builds. */
  SYNC.RELAY_QUERY = {};
  function withRelayQuery(url) {
    var raw = String(url || '');
    Object.keys(SYNC.RELAY_QUERY).forEach(function (base) {
      if (raw.indexOf(base) === 0 && raw.indexOf(SYNC.RELAY_QUERY[base]) < 0) {
        raw += (raw.indexOf('?') >= 0 ? '&' : '?') + SYNC.RELAY_QUERY[base];
      }
    });
    return raw;
  }
  SYNC.withRelayQuery = withRelayQuery;
  if (global.fetch) {
    var relayFetch = global.fetch.bind(global);
    global.fetch = function (resource, options) {
      if (typeof resource === 'string') resource = withRelayQuery(resource);
      else if (resource && resource.url) {
        var next = withRelayQuery(resource.url);
        if (next !== resource.url) resource = new Request(next, resource);
      }
      return relayFetch(resource, options);
    };
  }

  SYNC.state = function () { return Object.assign({}, state); };
  /* The relay this pairing actually talks to (it may be the backup after a
     failover), or '' when not paired through a relay. */
  SYNC.relayBase = function () {
    return (cfg && cfg.mode === 'relay' && cfg.relayUrl) ? relayTransport.base() : '';
  };
  SYNC.on = function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; };
  SYNC.isConfigured = function () { return !!(cfg && (cfg.mode === 'cloud' ? (cfg.endpoint && cfg.publishableKey) : cfg.relayUrl)); };
  SYNC.transportName = function () { return cfg ? cfg.mode : 'off'; };
  /* Shared SDK client — also used by the AI helper so only one client exists. */
  SYNC.cloudClient = cloudClient;
  SYNC.auth = function () { return cloudClient().then(function (c) { return c.auth; }); };

  SYNC.init = function (options) {
    cfg = loadCfg();
    /* Cloud mode is retired (see loadSdk). A leftover cloud config would only
       try to load the remote SDK, so it is cleared and injected cloud configs
       are ignored. Relay pairings are untouched. */
    if (cfg && cfg.mode === 'cloud') saveCfg(null);
    state.online = navigator.onLine !== false;
    if (cfg) {
      state.transport = cfg.mode;
      state.phase = 'idle';
      state.email = Store.meta().email || '';
      /* The pairing code is what the card shows, so it has to survive a
         reload. Older builds wrote it only into the pair file, not into the
         config, so fall back to the pair file — otherwise a paired device
         would open Settings and be told it is not paired. */
      state.code = cfg.code || (loadPair() && loadPair().code) || '';
      state.lastSync = Store.meta().lastSync || 0;
    }
    refreshPending();

    /* Ten quick cycles at launch.
       A device that was closed, asleep or offline should catch up the moment
       it opens, not after its first scheduled poll — and not only if a change
       event happened to fire. */
    function launchBurst() {
      var left = 2;
      var t = setInterval(function () {
        if (!cfg || left <= 0) { clearInterval(t); return; }
        left -= 1;
        cycle('burst');
      }, 2500);
    }

    /* Anything still dirty a second later is pushed anyway.
       The change event covers ordinary edits, but a missed event — an import,
       a restore, a mutation from a tool — used to sit on the device until the
       next unrelated change. This sweeper closes that hole. */
    var sweepTimer = null;
    function startSweeper() {
      if (sweepTimer) return;
      sweepTimer = setInterval(function () {
        if (!cfg || busy || (pushRetryAt && Date.now() < pushRetryAt)) return;
        try { if (Store.dirty().length) cycle('sweep'); } catch (e) { /* ignore */ }
      }, 500);
    }
    startSweeperGlobal = startSweeper;

    if (cfg) { launchBurst(); startSweeper(); }

    /* Boot sends the real outbox and pulls remote changes. Older builds could
       leave clean, never-uploaded rows behind, so the first patched launch does
       ONE pull-first reconciliation. It never bumps old revisions and is marked
       complete only after the full merge succeeds. */
    if (cfg && cfg.mode === 'relay' && activeCode()) {
      var reconcileKey = 'landscape.reconcile.pullFirst.v1.' + activeCode();
      var reconciled = false;
      try { reconciled = localStorage.getItem(reconcileKey) === '1'; } catch (e) {}
      if (!reconciled) setTimeout(function () {
        if (!cfg || cfg.mode !== 'relay' || !activeCode()) return;
        cycle('stream-recovery').then(function (r) {
          if (r && r.ok) try { localStorage.setItem(reconcileKey, '1'); } catch (e) {}
        }).catch(function () { /* retry on the next launch */ });
      }, 900);
    }

    Store.on(function (evt) {
      if (evt && (evt.type === 'change' || evt.type === 'settings' || (evt.type === 'reload' && evt.reason !== 'wipe'))) scheduleFlush();
    });

    window.addEventListener('online', function () {
      state.online = true; emit(); cycle('online');
    });
    window.addEventListener('offline', function () {
      state.online = false; emit();
    });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) cycle('visible');
      schedulePoll();
    });
    window.addEventListener('focus', function () { cycle('focus'); });

    state.started = true;
    emit();
    if (cfg) {
      /* A pairing made before V4 holds a legacy code. Rekey it first — the
         relay keeps the old code as an alias, so nothing is disconnected —
         then start syncing on the new one. */
      SYNC.migrateCode().then(function () {
        setTimeout(function () { cycle('boot'); }, 600);
      });
      schedulePoll();
    }
    return SYNC;
  };

  /* Retired: never switch to the transport that loads remote code. */
  SYNC.configureCloud = function () { return false; };

  var startSweeperGlobal = null;
  SYNC.configureRelay = function (relayUrl, code) {
    saveCfg({ mode: 'relay', relayUrl: relayUrl, code: code || '' });
    /* A code typed in Settings is a pairing too. Without saving it here,
       pairCode() returned '' and everything that reads it — the device list,
       the transfer station — silently did nothing. */
    if (code) savePair(code, relayUrl);
    state.transport = 'relay';
    state.phase = 'idle';
    state.code = code || '';
    if (startSweeperGlobal) startSweeperGlobal();
    emit();
    return true;
  };

  SYNC.disable = function () {
    saveCfg(null);
    state.transport = 'off';
    state.phase = 'off';
    state.email = '';
    state.code = '';
    state.devices = [];
    state.deviceCount = 0;
    stopStream();
    clearTimeout(pollTimer);
    emit();
  };

  SYNC.pending = function () { refreshPending(); return state.pending; };

  /* ---- auth ---- */
  SYNC.signInWithPassword = function (email, password) {
    var t = transport();
    if (!t || !t.signInPassword) return Promise.reject(new Error('Sync is not configured'));
    return t.signInPassword(email, password).then(function () {
      Store.setMeta({ email: email, syncEnabled: true });
      emit();
      return cycle('signin');
    });
  };

  SYNC.sendCode = function (email) {
    var t = transport();
    if (!t || !t.sendOtp) return Promise.reject(new Error('Sync is not configured'));
    return t.sendOtp(email);
  };

  SYNC.signInWithCode = function (email, pending, token, password) {
    var t = transport();
    if (!t || !t.verifyOtp) return Promise.reject(new Error('Sync is not configured'));
    return t.verifyOtp(email, pending.verificationId, pending.isExistingUser, token, password).then(function () {
      Store.setMeta({ email: email, syncEnabled: true });
      emit();
      return cycle('signin');
    });
  };

  SYNC.resetPassword = function (email) {
    var t = transport();
    if (!t || !t.resetPassword) return Promise.reject(new Error('Sync is not configured'));
    return t.resetPassword(email);
  };

  SYNC.changePassword = function (o, n) {
    var t = transport();
    if (!t || !t.changePassword) return Promise.reject(new Error('Sync is not configured'));
    return t.changePassword(o, n);
  };

  SYNC.signInRelay = function (url, code) {
    SYNC.configureRelay(url, code);
    return relayTransport.signIn(code).then(function () {
      Store.setMeta({ syncEnabled: true });
      emit();
      return cycle('signin');
    });
  };

  SYNC.signOut = function () {
    var t = transport();
    var p = (t && t.signOut) ? t.signOut() : Promise.resolve();
    return p.catch(function () {}).then(function () {
      state.email = '';
      state.code = '';
      Store.setMeta({ email: '', syncEnabled: false });
      stopStream();
      emit();
    });
  };

  SYNC.now = function () { return cycle('manual'); };

  SYNC.restore = function () {
    var t = transport();
    if (!t) return Promise.resolve();
    return cycle('recover');
  };

  /* Re-pull every page from the beginning, without uploading the local state
     first. This is the safe path after an empty or interrupted local restore. */
  SYNC.fullResync = function () {
    return cycle('recover');
  };

  /* ---------------------------------------------------------------- */
  /* Pairing — the zero-friction path that makes laptop ⇄ phone work   */
  /* ---------------------------------------------------------------- */
  var LS_PAIR = 'sp.pair.v1';

  /* A short, human-readable shared secret. Both devices must use the same one
     to land in the same relay room.
     Format: xxxx-xxxx-xxxx, every x a random lower-case letter. No product
     name, no digits that can be confused with letters. 26^12 combinations. */
  SYNC.newPairCode = function () {
    var alphabet = 'abcdefghijklmnopqrstuvwxyz';
    var out = '';
    var bytes;
    try {
      bytes = new Uint8Array(12);
      (global.crypto || global.msCrypto).getRandomValues(bytes);
    } catch (e) {
      bytes = new Uint8Array(12);
      for (var i = 0; i < 12; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    for (var j = 0; j < 12; j++) {
      if (j === 4 || j === 8) out += '-';
      out += alphabet[bytes[j] % alphabet.length];
    }
    return out;
  };

  SYNC.isCurrentCode = function (code) { return CODE_RE.test(String(code || '')); };

  function loadPair() {
    try {
      var raw = localStorage.getItem(LS_PAIR);
      if (!raw) return null;
      var o = JSON.parse(raw);
      return (o && o.code) ? o : null;
    } catch (e) { return null; }
  }

  function savePair(code, url) {
    try {
      localStorage.setItem(LS_PAIR, JSON.stringify({ code: code, url: url || '', at: new Date().toISOString() }));
    } catch (e) {}
  }

  /* One answer to "which room am I in". A pairing made by an older build wrote
     the code only into the pair file, so every caller that read `cfg.code`
     directly would quietly do nothing on those devices — no device list, no
     rename, no migration. */
  function activeCode() {
    if (cfg && cfg.code) return cfg.code;
    var p = loadPair();
    return (p && p.code) || '';
  }
  SYNC.activeCode = activeCode;

  SYNC.pairCode = function () {
    var p = loadPair();
    return p ? p.code : '';
  };

  /* Ask one relay to move a legacy code to the current format. The relay keeps
     the old code as an alias forever, so a device that has not been updated
     still reaches the same room. Returns the code to use from now on. */
  function rekeyAt(base, code) {
    if (!base || !code || CODE_RE.test(code)) return Promise.resolve(code);
    return fetch(base + '/api/sync/rekey', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code })
    }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (j) {
      return (j && j.ok && j.code) ? j.code : code;
    }).catch(function () { return code; });
  }
  SYNC.rekeyAt = rekeyAt;

  /* Called on boot. A pairing created before V4 still holds a legacy code;
     this turns it into the current format without touching the room, so the
     laptop and phone stay linked to the same data. */
  SYNC.migrateCode = function () {
    if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.resolve('');
    if (CODE_RE.test(activeCode())) return Promise.resolve(activeCode());
    var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
    var old = activeCode();
    return rekeyAt(base, old).then(function (next) {
      if (!next || next === old) return old;
      savePair(next, base);
      saveCfg({ mode: 'relay', relayUrl: base, code: next });
      state.code = next;
      try { Store.setMeta({ syncCode: next }); } catch (e) {}
      emit();
      return next;
    });
  };

  /* Fresh information about the room: devices, record count, creation date. */
  SYNC.roomInfo = function () {
    if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.resolve(null);
    var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
    return fetch(base + '/api/sync/room?code=' + encodeURIComponent(activeCode()))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.ok) return null;
        state.devices = j.devices || [];
        state.deviceCount = j.deviceCount || 0;
        state.deviceLimit = j.deviceLimit || 20;
        state.roomCreated = j.created || state.roomCreated;
        emit();
        return j;
      }).catch(function () { return null; });
  };

  /* Remove another device from the pairing. The data stays; only the
     registration goes. */
  SYNC.removeDevice = function (deviceId) {
    if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.reject(new Error('not paired'));
    var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
    return fetch(base + '/api/sync/device', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: activeCode(), op: 'remove', deviceId: deviceId })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || 'failed');
      state.devices = j.devices || [];
      state.deviceCount = j.deviceCount || 0;
      emit();
      return j;
    });
  };

  /* Rename this device (or another one). The name is what the other device
     sees in the list, so it is worth being able to correct. */
  SYNC.renameDevice = function (deviceId, name) {
    if (!cfg || cfg.mode !== 'relay' || !activeCode()) return Promise.reject(new Error('not paired'));
    var base = String(cfg.relayUrl || '').replace(/\/+$/, '');
    return fetch(base + '/api/sync/device', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: activeCode(), op: 'rename', deviceId: deviceId, name: name })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || 'failed');
      state.devices = j.devices || [];
      emit();
      return j;
    });
  };

  /* Canonical relay addresses, tried in order when this page's own origin does
     not answer.
   *
   * The app is normally served BY its relay, so the same-origin probe below is
   * all that is ever needed. But the page can also be running from a cached copy
   * or from an address that has since moved — and a same-origin-only lookup then
   * reports "no sync server" while the relay is alive and perfectly reachable.
   * That is exactly what a stale install produces, so fall back instead of
   * giving up.
   *
   * Keep the first entry in step with desktop/app/main.js (DEFAULT_URL) and
   * mobile/.../MainActivity.java (APP_URL). */
  /* Standalone deployments discover the same-origin relay automatically via
     `/api/sync/health`; leave pre-configured external fallbacks empty. */
  SYNC.KNOWN_RELAYS = [];

  /* Ask one address whether it is our relay.
     Resolves to { base, reason, status } where reason is 'ok' | 'status' |
     'not-relay' | 'unreachable', so the UI can say what actually went wrong
     instead of a blanket "not found". */
  function probeRelay(base) {
    if (!base) return Promise.resolve({ base: null, reason: 'unreachable' });
    var opts = { method: 'GET' };
    var ctl = null, timer = null;
    try {
      ctl = new AbortController();
      opts.signal = ctl.signal;
      /* A request that hangs must not leave the button spinning for ever. */
      timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 12000);
    } catch (e) { /* no AbortController: rely on the platform timeout */ }

    return fetch(base + '/api/sync/health', opts)
      .then(function (r) {
        if (!r.ok) return { base: base, reason: 'status', status: r.status };
        return r.json().then(function (j) {
          return (j && j.ok && (j.app === 'Landscape relay' || /relay$/i.test(String(j.app || ''))))
            ? { base: base, reason: 'ok' }
            : { base: base, reason: 'not-relay' };
        }, function () { return { base: base, reason: 'not-relay' }; });
      })
      .catch(function () { return { base: base, reason: 'unreachable' }; })
      .then(function (res) { if (timer) clearTimeout(timer); return res; });
  }

  function relayCandidates() {
    var list = [];
    var origin = (global.location && global.location.origin) || '';
    if (origin && origin !== 'null' && origin.indexOf('http') === 0) list.push(origin);
    (SYNC.KNOWN_RELAYS || []).forEach(function (u) {
      var c = String(u || '').replace(/\/+$/, '');
      if (c && list.indexOf(c) === -1) list.push(c);
    });
    return list;
  }

  /* The full result, including why the search failed and what it tried. */
  SYNC.findRelay = function () {
    var list = relayCandidates();
    if (!list.length) return Promise.resolve({ base: null, reason: 'none', tried: [] });
    var first = null;
    function step(i) {
      if (i >= list.length) {
        /* Carry the first (most informative) failure through, including its
           HTTP status and the address it came from, so the UI can say which
           host answered badly instead of a blanket "not found". */
        return Promise.resolve({
          base: null,
          reason: (first && first.reason) || 'none',
          status: first && first.status,
          host: first && first.base,
          tried: list
        });
      }
      return probeRelay(list[i]).then(function (res) {
        if (res.reason === 'ok') return { base: res.base, reason: 'ok', tried: list.slice(0, i + 1) };
        if (!first) first = res;
        return step(i + 1);
      });
    }
    return step(0);
  };

  /* Move an existing pairing when its relay has disappeared. The code and all
     local records stay put; an empty replacement room is seeded from this
     device, while a populated replacement is pulled from cursor zero first. */
  var relayRecovery = null;
  var lastRelayRecovery = 0;
  function recoverRelay(preferredBase) {
    if (!cfg || cfg.mode !== 'relay') return Promise.resolve(null);
    if (relayRecovery) return relayRecovery;
    if (Date.now() - lastRelayRecovery < 15000) return Promise.resolve(null);
    lastRelayRecovery = Date.now();
    var previous = relayTransport.base();
    var finder = preferredBase ? probeRelay(preferredBase) : SYNC.findRelay();
    relayRecovery = finder.then(function (found) {
      if (!found || !found.base || found.base === previous || !cfg || cfg.mode !== 'relay') return null;
      var code = activeCode();
      saveCfg({ mode: 'relay', relayUrl: found.base, code: code });
      savePair(code, found.base);
      state.transport = 'relay';
      state.code = code;
      emit();
      return relayTransport.signIn(code).then(function (info) {
        Store.setCursor(0);
        return cycle('stream-recovery').then(function () {
          subscribeRelay();
          schedulePoll();
          return found.base;
        });
      });
    }).catch(function () { return null; }).then(function (result) {
      relayRecovery = null;
      return result;
    });
    return relayRecovery;
  }
  SYNC.recoverRelay = recoverRelay;

  /* Convenience wrapper: just the address, or null. */
  SYNC.detectRelay = function () {
    return SYNC.findRelay().then(function (r) { return r.base; });
  };

  /* Throws a tagged error so the caller can explain the actual cause. */
  function relayError(res, tried) {
    var e = new Error('No sync relay found at this address');
    e.code = 'no_relay';
    e.reason = (res && res.reason) || 'none';
    e.status = res && res.status;
    e.host = res && res.base;
    e.tried = tried || (res && res.tried) || [];
    return e;
  }

  /**
   * Pair this device. `code` defaults to the stored one (or a fresh one),
   * `url` defaults to the current origin when that origin is a relay.
   */
  SYNC.pair = function (code, url) {
    code = String(code || '').trim().toLowerCase() || SYNC.pairCode() || SYNC.newPairCode();
    var resolved = String(url || '').trim() || (loadPair() && loadPair().url) || '';
    var findUrl = resolved
      ? probeRelay(resolved).then(function (res) {
          if (res.reason === 'ok') return res.base;
          /* A saved address can go stale. Do not strand the phone there when
             the primary and backup relays are both healthy. */
          return SYNC.findRelay().then(function (found) {
            if (found.base) return found.base;
            throw relayError(res, [resolved].concat(found.tried || []));
          });
        })
      : SYNC.findRelay().then(function (res) {
          if (res.base) return res.base;
          throw relayError(res, res.tried);
        });
    return findUrl.then(function (base) {
      /* Move a legacy code to the current format *before* pairing. The relay
         keeps the old code as an alias, so this cannot disconnect a device
         that is still using it. */
      return rekeyAt(base, code).then(function (canonical) {
        code = canonical || code;
        savePair(code, base);
        SYNC.configureRelay(base, code);
        /* Subscribe BEFORE the initial full upload. Otherwise every edit made
           while a new device is reconciling is invisible until that upload and
           the next poll finish — the measured 2–3 second pairing blind spot. */
        subscribeRelay();
        return relayTransport.signIn(code).then(function (info) {
          var live = (info && info.code) || code;
          Store.setMeta({ syncEnabled: true, syncCode: live });
          state.code = live;
          emit();
          /* Always pull the room before offering local rows. Both populated and
             empty rooms use the same path; original revisions are preserved. */
          Store.setCursor(0);
          return cycle('stream-recovery');
        }).then(function () {
          /* The subscription established above remains open; do not tear it
             down and recreate it after the upload, which would add another gap. */
          schedulePoll();
          return { ok: true, code: liveCode(), url: base };
        });
      });
    });

    function liveCode() {
      return (state.code || code || '');
    }
  };

  SYNC.unpair = function () {
    try { localStorage.removeItem(LS_PAIR); } catch (e) {}
    state.devices = [];
    state.deviceCount = 0;
    state.deviceId = '';
    state.roomCreated = '';
    return SYNC.disable();
  };

  /** Mark every local record dirty and upload it (used to seed a room). */
  SYNC.pushAll = function () {
    markAllDirty();
    return cycle('push-all');
  };

  /* Notifications join the same read queue as polling and full recovery.
     Independent stream reads could otherwise answer after a cursor reset and
     jump a paginated recovery past hundreds of notes. Uploads still have their
     own serialized chain, so a slow pull never blocks a local edit from sending. */
  function streamNow() {
    if (!cfg) return Promise.resolve({ ok: false, error: 'not configured' });
    return cycle('stream');
  }

  /* Keep one live SSE subscription for the active relay config. */
  function stopStream() {
    var stop = esStop;
    esStop = null;
    if (typeof stop === 'function') { try { stop(); } catch (e) {} }
  }

  function subscribeRelay() {
    stopStream();
    var t = transport();
    if (!t || !t.subscribe) return;
    esStop = t.subscribe(streamNow) || null;
  }
  SYNC.subscribeRelay = subscribeRelay;

  /* Accept ?pair=CODE (used by the packaged .exe / .apk so they pair with no
     typing at all) and ?relay=URL for a self-hosted relay. The parameters are
     removed from the address bar immediately.

     A link must never re-pair a device on its own: pairing uploads every
     local record to that room, so a crafted link could copy a student's data
     to someone else's room or server. The app passes `options.confirm(info)`,
     which shows the code and host and resolves to true only when the user
     agrees. Without that callback nothing is paired (the safe default).
     `relay` is accepted only when it is one of KNOWN_RELAYS (https) or this
     page's own origin; any other relay makes the whole link be ignored.
     A link for the pairing this device already has is a no-op. */
  function trustedRelayOrigin(raw) {
    var u;
    try { u = new URL(String(raw || ''), global.location.href); } catch (e) { return ''; }
    var origin = u.origin;
    var here = (global.location && global.location.origin) || '';
    if (here && here !== 'null' && origin === here) return origin;
    if (u.protocol !== 'https:') return '';
    var known = (SYNC.KNOWN_RELAYS || []).map(function (k) { return String(k || '').replace(/\/+$/, ''); });
    return known.indexOf(origin) >= 0 ? origin : '';
  }
  SYNC.isTrustedRelay = function (url) { return !!trustedRelayOrigin(url); };

  SYNC.consumePairLink = function (options) {
    if (!global.location || !global.location.search) return Promise.resolve(null);
    var q = {};
    global.location.search.replace(/^\?/, '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('=');
      try {
        var k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i));
        var v = decodeURIComponent(i < 0 ? '' : kv.slice(i + 1));
        q[k] = v;
      } catch (e) { /* a malformed pair is ignored */ }
    });
    var code = String(q.pair || q.code || '').trim().toLowerCase();
    var relay = String(q.relay || '').trim();
    if (!code && !relay) return Promise.resolve(null);

    /* Strip only the pairing parameters. Others (sharecode on gated hosts)
       are still needed by later requests. */
    if (global.history && global.history.replaceState) {
      try {
        var here = new URL(global.location.href);
        ['pair', 'code', 'relay'].forEach(function (k) { here.searchParams.delete(k); });
        global.history.replaceState(null, '', here.pathname + here.search + here.hash);
      } catch (e) {}
    }

    if (code && !/^[a-z0-9][a-z0-9-]{3,63}$/.test(code)) return Promise.resolve(null);
    var relayOrigin = '';
    if (relay) {
      relayOrigin = trustedRelayOrigin(relay);
      if (!relayOrigin) return Promise.resolve(null);
    }

    var current = activeCode();
    var currentRelay = (cfg && cfg.mode === 'relay') ? relayTransport.base() : '';
    if (current && (!code || code === current) && (!relayOrigin || relayOrigin === currentRelay)) {
      return Promise.resolve(null);
    }

    var confirmFn = options && options.confirm;
    if (typeof confirmFn !== 'function') return Promise.resolve(null);
    var host = relayOrigin || currentRelay || ((loadPair() && loadPair().url) || '') ||
      ((global.location && global.location.origin) || '');
    var info = {
      code: code || current || '',
      host: String(host).replace(/^https?:\/\//, ''),
      relay: relayOrigin,
      replacing: !!current,
      currentCode: current
    };
    return Promise.resolve().then(function () { return confirmFn(info); }).then(function (ok) {
      if (ok !== true) return null;
      return SYNC.pair(code, relayOrigin || undefined);
    }).catch(function () { return null; });
  };

  global.SYNC = SYNC;

