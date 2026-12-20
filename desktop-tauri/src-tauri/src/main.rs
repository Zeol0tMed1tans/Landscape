#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use rusqlite::{params, Connection, TransactionBehavior};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::fs;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{Emitter, LogicalSize, Manager, PhysicalPosition, Position, Size, State, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

struct DirtyWindows(Mutex<HashSet<String>>);
struct QuickCaptureGuard {
    pinned: bool,
    last_summoned_ms: u64,
}
struct QuickCaptureGuardState(Mutex<QuickCaptureGuard>);

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}
struct DbInner {
    conn: Connection,
    integrity_ok: bool,
    integrity_error: Option<String>,
    quarantined_path: Option<String>,
}
struct DbState(Mutex<DbInner>);
struct ShortcutCfgState(Mutex<ShortcutStatus>);

#[derive(Serialize, Deserialize, Clone)]
struct DbRow {
    collection: String,
    id: String,
    rev: i64,
    upd: String,
    dev: String,
    del: i32,
    dirty: i32,
    payload_json: String,
}

#[derive(Serialize, Deserialize, Clone)]
struct KvEntry {
    key: String,
    value_json: String,
}

#[derive(Serialize, Deserialize, Clone)]
struct SnapshotRow {
    id: String,
    kind: String,
    created_at: String,
    build: String,
    envelope_json: String,
}

#[derive(Serialize, Deserialize, Clone)]
struct BootstrapPayload {
    records: Vec<DbRow>,
    kv: Vec<KvEntry>,
    snapshots: Vec<SnapshotRow>,
    integrity_ok: bool,
    integrity_error: Option<String>,
    quarantined_path: Option<String>,
}

#[derive(Serialize, Deserialize, Clone)]
struct UpsertAck {
    ok: bool,
    upserted: usize,
    kv_written: usize,
}

#[derive(Serialize, Deserialize, Clone)]
struct StoreCommittedEvent {
    source_window: String,
    rows: Vec<DbRow>,
    kv: Vec<KvEntry>,
    meta_rev: Option<i64>,
    wiped: bool,
}

#[derive(Serialize, Deserialize, Clone)]
struct NoteSearchHit {
    note_id: String,
    collection: String,
    title: String,
    snippet: String,
    rank: f64,
}

#[derive(Serialize, Deserialize, Clone)]
struct ShortcutStatus {
    active: bool,
    conflict: bool,
    accelerator: Option<String>,
    error: Option<String>,
}

fn fnv1a_32(bytes: &[u8]) -> u32 {
    let mut h: u32 = 0x811c_9dc5;
    for &b in bytes {
        h ^= b as u32;
        h = h.wrapping_mul(0x0100_0193);
    }
    h
}

fn sanitize_label(raw: &str) -> String {
    let hash = fnv1a_32(raw.as_bytes());
    let cleaned: String = raw
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .take(32)
        .collect();
    let trimmed = cleaned.trim_matches('_');
    if trimmed.is_empty() {
        format!("note-{:08x}", hash)
    } else {
        format!("note-{}-{:08x}", trimmed, hash)
    }
}

fn url_encode_component(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 2);
    for &b in input.as_bytes() {
        let is_unreserved = b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~');
        if is_unreserved {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{:02X}", b));
        }
    }
    out
}

fn extract_note_fts_fields(payload_json: &str) -> (String, String, String, bool) {
    let val: serde_json::Value = match serde_json::from_str(payload_json) {
        Ok(v) => v,
        Err(_) => return (String::new(), String::new(), String::new(), false),
    };
    let is_unspoken = val
        .get("unspoken")
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    let title = val
        .get("title")
        .or_else(|| val.get("name"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let body = val
        .get("body")
        .or_else(|| val.get("content"))
        .or_else(|| val.get("text"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let tags = match val.get("tags") {
        Some(serde_json::Value::Array(arr)) => arr
            .iter()
            .filter_map(|x| x.as_str())
            .collect::<Vec<_>>()
            .join(" "),
        Some(serde_json::Value::String(s)) => s.clone(),
        _ => String::new(),
    };
    (title, body, tags, is_unspoken)
}

fn extract_holiday_fields(payload_json: &str) -> (String, String, String, i32, i32) {
    let val: serde_json::Value = match serde_json::from_str(payload_json) {
        Ok(v) => v,
        Err(_) => return ("Holiday".to_string(), String::new(), String::new(), 1, 1),
    };
    let name = val
        .get("name")
        .and_then(|v| v.as_str())
        .unwrap_or("Holiday")
        .to_string();
    let start_date = val
        .get("start")
        .or_else(|| val.get("startDate"))
        .or_else(|| val.get("date"))
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();
    let end_date = val
        .get("end")
        .or_else(|| val.get("endDate"))
        .and_then(|v| v.as_str())
        .unwrap_or(&start_date)
        .to_string();
    let auto_shift = if val.get("autoShift").and_then(|v| v.as_bool()) == Some(false) { 0 } else { 1 };
    let spread_load = if val.get("spreadLoad").and_then(|v| v.as_bool()) == Some(false) { 0 } else { 1 };
    (name, start_date, end_date, auto_shift, spread_load)
}

fn build_fts_query(raw: &str) -> String {
    let mut tokens: Vec<String> = Vec::new();
    for part in raw.split_whitespace() {
        let clean: String = part
            .chars()
            .filter(|c| c.is_alphanumeric() || *c == '_' || *c == '-')
            .collect();
        if !clean.is_empty() {
            tokens.push(format!("\"{}\"*", clean));
        }
        if tokens.len() >= 8 {
            break;
        }
    }
    tokens.join(" AND ")
}

fn position_quick_capture_on_cursor_monitor(app: &tauri::AppHandle, wv: &tauri::WebviewWindow) {
    let mut positioned = false;
    if let (Ok(cursor), Ok(monitors)) = (app.cursor_position(), wv.available_monitors()) {
        for mon in monitors {
            let pos = mon.position();
            let sz = mon.size();
            let left = pos.x as f64;
            let top = pos.y as f64;
            let right = left + sz.width as f64;
            let bottom = top + sz.height as f64;
            if cursor.x >= left && cursor.x <= right && cursor.y >= top && cursor.y <= bottom {
                let win_w = wv.outer_size().map(|s| s.width as i32).unwrap_or(660);
                let x = pos.x + ((sz.width as i32 - win_w) / 2).max(0);
                let y = pos.y + ((sz.height as f64) * 0.22) as i32;
                if wv.set_position(Position::Physical(PhysicalPosition::new(x, y))).is_ok() {
                    positioned = true;
                }
                break;
            }
        }
    }
    if !positioned {
        let _ = wv.center();
    }
}

fn toggle_quick_capture(app: &tauri::AppHandle) {
    if let Some(wv) = app.get_webview_window("quick-capture") {
        let visible = wv.is_visible().unwrap_or(false);
        if visible {
            {
                let qg = app.state::<QuickCaptureGuardState>();
                if let Ok(mut guard) = qg.0.lock() {
                    guard.pinned = false;
                };
            }
            let _ = wv.hide();
        } else {
            {
                let qg = app.state::<QuickCaptureGuardState>();
                if let Ok(mut guard) = qg.0.lock() {
                    guard.last_summoned_ms = now_ms();
                };
            }
            position_quick_capture_on_cursor_monitor(app, &wv);
            let _ = wv.show();
            let _ = wv.set_focus();
            let _ = wv.eval("window.__onQuickCaptureSummoned && window.__onQuickCaptureSummoned()");
        }
    }
}

fn apply_quick_capture_shortcut(app: &tauri::AppHandle, accel: Option<String>) -> ShortcutStatus {
    let _ = app.global_shortcut().unregister_all();
    let trimmed = accel
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("disabled") && !s.eq_ignore_ascii_case("none"));
    let Some(acc) = trimmed else {
        return ShortcutStatus {
            active: false,
            conflict: false,
            accelerator: None,
            error: None,
        };
    };
    match app.global_shortcut().on_shortcut(acc.as_str(), move |app_h, _sc, event| {
        if event.state() == ShortcutState::Pressed {
            toggle_quick_capture(app_h);
        }
    }) {
        Ok(()) => ShortcutStatus {
            active: true,
            conflict: false,
            accelerator: Some(acc),
            error: None,
        },
        Err(e) => ShortcutStatus {
            active: false,
            conflict: true,
            accelerator: Some(acc),
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
async fn open_note_window(app: tauri::AppHandle, note_id: String, title: String) -> Result<String, String> {
    let label = sanitize_label(&note_id);
    if let Some(existing) = app.get_webview_window(&label) {
        existing.set_focus().map_err(|e| e.to_string())?;
        return Ok(label);
    }
    let url = format!("index.html?window=note&noteId={}", url_encode_component(&note_id));
    let win_title = if title.trim().is_empty() {
        "Bridgewater Note".to_string()
    } else {
        format!("{} — Bridgewater", title.trim())
    };
    WebviewWindowBuilder::new(&app, &label, WebviewUrl::App(url.into()))
        .title(win_title)
        .inner_size(940.0, 720.0)
        .min_inner_size(520.0, 420.0)
        .resizable(true)
        .build()
        .map_err(|e| e.to_string())?;
    Ok(label)
}

#[tauri::command]
fn set_window_dirty(window: tauri::WebviewWindow, state: State<'_, DirtyWindows>, dirty: bool) {
    if let Ok(mut set) = state.0.lock() {
        if dirty {
            set.insert(window.label().to_string());
        } else {
            set.remove(window.label());
        }
    };
}

#[tauri::command]
fn force_close_window(window: tauri::WebviewWindow, state: State<'_, DirtyWindows>) -> Result<(), String> {
    if let Ok(mut set) = state.0.lock() {
        set.remove(window.label());
    };
    window.destroy().map_err(|e| e.to_string())
}

#[tauri::command]
fn storage_bootstrap(db: State<'_, DbState>) -> Result<BootstrapPayload, String> {
    let guard = db.0.lock().map_err(|_| "db mutex poisoned".to_string())?;
    let integrity_ok = guard.integrity_ok;
    let integrity_error = guard.integrity_error.clone();
    let quarantined_path = guard.quarantined_path.clone();
    let conn = &guard.conn;
    let mut records = Vec::new();
    {
        let mut stmt = conn
            .prepare("SELECT collection, id, rev, upd, dev, del, dirty, payload_json FROM records")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| {
                Ok(DbRow {
                    collection: r.get(0)?,
                    id: r.get(1)?,
                    rev: r.get(2)?,
                    upd: r.get(3)?,
                    dev: r.get(4)?,
                    del: r.get(5)?,
                    dirty: r.get(6)?,
                    payload_json: r.get(7)?,
                })
            })
            .map_err(|e| e.to_string())?;
        for row in rows {
            records.push(row.map_err(|e| e.to_string())?);
        }
    };

    let mut kv = Vec::new();
    {
        let mut stmt = conn
            .prepare("SELECT key, value_json FROM kv_meta")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| {
                Ok(KvEntry {
                    key: r.get(0)?,
                    value_json: r.get(1)?,
                })
            })
            .map_err(|e| e.to_string())?;
        for row in rows {
            kv.push(row.map_err(|e| e.to_string())?);
        }
    };

    let mut snapshots = Vec::new();
    {
        let mut stmt = conn
            .prepare("SELECT id, kind, created_at, build, envelope_json FROM snapshots ORDER BY created_at DESC LIMIT 32")
            .map_err(|e| e.to_string())?;
        let rows = stmt
            .query_map([], |r| {
                Ok(SnapshotRow {
                    id: r.get(0)?,
                    kind: r.get(1)?,
                    created_at: r.get(2)?,
                    build: r.get(3)?,
                    envelope_json: r.get(4)?,
                })
            })
            .map_err(|e| e.to_string())?;
        for row in rows {
            snapshots.push(row.map_err(|e| e.to_string())?);
        }
    };

    Ok(BootstrapPayload {
        records,
        kv,
        snapshots,
        integrity_ok,
        integrity_error,
        quarantined_path,
    })
}

#[tauri::command]
fn storage_upsert_batch(
    app: tauri::AppHandle,
    window: tauri::WebviewWindow,
    db: State<'_, DbState>,
    rows: Vec<DbRow>,
    kv: Vec<KvEntry>,
    meta_rev: Option<i64>,
) -> Result<UpsertAck, String> {
    let upserted = rows.len();
    let kv_written = kv.len();
    {
        let mut guard = db.0.lock().map_err(|_| "db mutex poisoned".to_string())?;
        let conn = &mut guard.conn;
        let map_db_err = |e: rusqlite::Error| -> String {
            let msg = e.to_string();
            let low = msg.to_lowercase();
            if low.contains("malformed") || low.contains("corrupt") || low.contains("not a database") {
                format!("SQLITE_CORRUPT: {}", msg)
            } else {
                msg
            }
        };
        let tx = conn
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(map_db_err)?;

        {
            let mut select_prev = tx
                .prepare("SELECT rev, del FROM records WHERE collection = ?1 AND id = ?2")
                .map_err(|e| e.to_string())?;
            let mut upsert_rec = tx
                .prepare(
                    "INSERT INTO records (collection, id, rev, upd, dev, del, dirty, payload_json)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
                     ON CONFLICT(collection, id) DO UPDATE SET
                       rev = excluded.rev,
                       upd = excluded.upd,
                       dev = excluded.dev,
                       del = excluded.del,
                       dirty = excluded.dirty,
                       payload_json = excluded.payload_json
                     WHERE excluded.rev >= records.rev",
                )
                .map_err(|e| e.to_string())?;
            let mut del_fts = tx
                .prepare("DELETE FROM notes_fts WHERE note_id = ?1 AND collection = ?2")
                .map_err(|e| e.to_string())?;
            let mut ins_fts = tx
                .prepare("INSERT INTO notes_fts (note_id, collection, title, body, tags) VALUES (?1, ?2, ?3, ?4, ?5)")
                .map_err(|e| e.to_string())?;
            let mut del_hol = tx
                .prepare("DELETE FROM holiday_periods WHERE id = ?1")
                .map_err(|e| e.to_string())?;
            let mut upsert_hol = tx
                .prepare(
                    "INSERT INTO holiday_periods (id, name, start_date, end_date, auto_shift, spread_load, rev, upd, del)
                     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
                     ON CONFLICT(id) DO UPDATE SET
                       name = excluded.name,
                       start_date = excluded.start_date,
                       end_date = excluded.end_date,
                       auto_shift = excluded.auto_shift,
                       spread_load = excluded.spread_load,
                       rev = excluded.rev,
                       upd = excluded.upd,
                       del = excluded.del",
                )
                .map_err(|e| e.to_string())?;

            for row in &rows {
                let prev_rev_del: Option<(i64, i32)> = select_prev
                    .query_row(params![row.collection, row.id], |r| Ok((r.get(0)?, r.get(1)?)))
                    .ok();
                let affected = upsert_rec
                    .execute(params![
                        row.collection,
                        row.id,
                        row.rev,
                        row.upd,
                        row.dev,
                        row.del,
                        row.dirty,
                        row.payload_json
                    ])
                    .map_err(map_db_err)?;

                if affected > 0
                    && (row.collection == "notes" || row.collection == "folio_note")
                    && prev_rev_del != Some((row.rev, row.del))
                {
                    del_fts
                        .execute(params![row.id, row.collection])
                        .map_err(map_db_err)?;
                    if row.del == 0 {
                        let (title, body, tags, is_unspoken) = extract_note_fts_fields(&row.payload_json);
                        if !is_unspoken {
                            ins_fts
                                .execute(params![row.id, row.collection, title, body, tags])
                                .map_err(map_db_err)?;
                        }
                    }
                }

                if affected > 0 && row.collection == "holidays" {
                    if row.del != 0 {
                        del_hol.execute(params![row.id]).map_err(map_db_err)?;
                    } else {
                        let (h_name, h_start, h_end, h_shift, h_spread) = extract_holiday_fields(&row.payload_json);
                        upsert_hol
                            .execute(params![
                                row.id,
                                h_name,
                                h_start,
                                h_end,
                                h_shift,
                                h_spread,
                                row.rev,
                                row.upd,
                                row.del
                            ])
                            .map_err(map_db_err)?;
                    }
                }
            }
        }

        {
            let mut upsert_kv = tx
                .prepare(
                    "INSERT INTO kv_meta (key, value_json) VALUES (?1, ?2)
                     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json",
                )
                .map_err(|e| e.to_string())?;
            for entry in &kv {
                upsert_kv
                    .execute(params![entry.key, entry.value_json])
                    .map_err(map_db_err)?;
            }
        }

        tx.commit().map_err(map_db_err)?;
    };

    let _ = app.emit(
        "store-rows-committed",
        StoreCommittedEvent {
            source_window: window.label().to_string(),
            rows,
            kv,
            meta_rev,
            wiped: false,
        },
    );

    Ok(UpsertAck {
        ok: true,
        upserted,
        kv_written,
    })
}

#[tauri::command]
fn storage_search_notes(
    db: State<'_, DbState>,
    query: String,
    limit: Option<u32>,
) -> Result<Vec<NoteSearchHit>, String> {
    let fts_q = build_fts_query(&query);
    if fts_q.is_empty() {
        return Ok(Vec::new());
    }
    let lim = limit.unwrap_or(30).clamp(1, 100) as i64;
    let guard = db.0.lock().map_err(|_| "db mutex poisoned".to_string())?;
    let conn = &guard.conn;
    let mut stmt = conn
        .prepare(
            "SELECT note_id, collection, title, snippet(notes_fts, 3, '', '', '...', 18), bm25(notes_fts)
             FROM notes_fts WHERE notes_fts MATCH ?1 ORDER BY bm25(notes_fts) LIMIT ?2",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![fts_q, lim], |r| {
            Ok(NoteSearchHit {
                note_id: r.get(0)?,
                collection: r.get(1)?,
                title: r.get(2)?,
                snippet: r.get(3)?,
                rank: r.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?;
    let mut hits = Vec::new();
    for hit in rows {
        hits.push(hit.map_err(|e| e.to_string())?);
    }
    Ok(hits)
}

#[tauri::command]
fn storage_save_snapshot(
    db: State<'_, DbState>,
    id: String,
    kind: String,
    created_at: String,
    build: String,
    envelope_json: String,
) -> Result<(), String> {
    let guard = db.0.lock().map_err(|_| "db mutex poisoned".to_string())?;
    let conn = &guard.conn;
    conn.execute(
        "INSERT INTO snapshots (id, kind, created_at, build, envelope_json)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(id) DO UPDATE SET
           kind = excluded.kind,
           created_at = excluded.created_at,
           build = excluded.build,
           envelope_json = excluded.envelope_json",
        params![id, kind, created_at, build, envelope_json],
    )
    .map_err(|e| e.to_string())?;
    let _ = conn.execute(
        "DELETE FROM snapshots WHERE kind = ?1 AND id NOT IN (
           SELECT id FROM snapshots WHERE kind = ?1 ORDER BY created_at DESC LIMIT 24
         )",
        params![kind],
    );
    Ok(())
}

#[tauri::command]
fn storage_wipe(
    app: tauri::AppHandle,
    window: tauri::WebviewWindow,
    db: State<'_, DbState>,
) -> Result<(), String> {
    {
        let mut guard = db.0.lock().map_err(|_| "db mutex poisoned".to_string())?;
        let conn = &mut guard.conn;
        let tx = conn
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(|e| e.to_string())?;
        tx.execute_batch(
            "DELETE FROM records;
             DELETE FROM kv_meta;
             DELETE FROM snapshots;
             DELETE FROM notes_fts;
             DELETE FROM holiday_periods;",
        )
        .map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
    };
    let _ = app.emit(
        "store-rows-committed",
        StoreCommittedEvent {
            source_window: window.label().to_string(),
            rows: Vec::new(),
            kv: Vec::new(),
            meta_rev: None,
            wiped: true,
        },
    );
    Ok(())
}

#[tauri::command]
fn configure_quick_capture_shortcut(
    app: tauri::AppHandle,
    sc_state: State<'_, ShortcutCfgState>,
    accelerator: Option<String>,
) -> ShortcutStatus {
    let status = apply_quick_capture_shortcut(&app, accelerator);
    if let Ok(mut guard) = sc_state.0.lock() {
        *guard = status.clone();
    };
    status
}

#[tauri::command]
fn get_quick_capture_shortcut_status(sc_state: State<'_, ShortcutCfgState>) -> ShortcutStatus {
    sc_state
        .0
        .lock()
        .map(|g| g.clone())
        .unwrap_or(ShortcutStatus {
            active: false,
            conflict: false,
            accelerator: None,
            error: Some("shortcut state unavailable".to_string()),
        })
}

#[tauri::command]
fn set_quick_capture_pinned(state: State<'_, QuickCaptureGuardState>, pinned: bool) -> Result<(), String> {
    if let Ok(mut guard) = state.0.lock() {
        guard.pinned = pinned;
    };
    Ok(())
}

#[tauri::command]
fn hide_quick_capture(app: tauri::AppHandle, state: State<'_, QuickCaptureGuardState>) -> Result<(), String> {
    if let Ok(mut guard) = state.0.lock() {
        guard.pinned = false;
    };
    if let Some(wv) = app.get_webview_window("quick-capture") {
        wv.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn resize_quick_capture(app: tauri::AppHandle, height: f64) -> Result<(), String> {
    let clamped = height.clamp(180.0, 620.0);
    if let Some(wv) = app.get_webview_window("quick-capture") {
        wv.set_size(Size::Logical(LogicalSize::new(660.0, clamped)))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn compute_kernel_exec(op: String, payload: serde_json::Value) -> Result<serde_json::Value, String> {
    landscape_compute::execute_kernel(&op, &payload)
}

#[cfg(target_os = "windows")]
const DEFAULT_SHORTCUT: &str = "CmdOrCtrl+Shift+Space";
#[cfg(not(target_os = "windows"))]
const DEFAULT_SHORTCUT: &str = "Alt+Space";

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .manage(DirtyWindows(Mutex::new(HashSet::new())))
        .manage(QuickCaptureGuardState(Mutex::new(QuickCaptureGuard {
            pinned: false,
            last_summoned_ms: 0,
        })))
        .manage(ShortcutCfgState(Mutex::new(ShortcutStatus {
            active: false,
            conflict: false,
            accelerator: Some(DEFAULT_SHORTCUT.to_string()),
            error: None,
        })))
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            fs::create_dir_all(&data_dir)?;
            let db_path = data_dir.join("landscape.sqlite");
            let schema_sql =
                "PRAGMA journal_mode = WAL;
                 PRAGMA synchronous = NORMAL;
                 PRAGMA busy_timeout = 5000;
                 CREATE TABLE IF NOT EXISTS records (
                   collection TEXT NOT NULL,
                   id TEXT NOT NULL,
                   rev INTEGER NOT NULL,
                   upd TEXT NOT NULL,
                   dev TEXT NOT NULL,
                   del INTEGER NOT NULL DEFAULT 0,
                   dirty INTEGER NOT NULL DEFAULT 0,
                   payload_json TEXT NOT NULL,
                   PRIMARY KEY (collection, id)
                 );
                 CREATE TABLE IF NOT EXISTS kv_meta (
                   key TEXT PRIMARY KEY,
                   value_json TEXT NOT NULL
                 );
                 CREATE TABLE IF NOT EXISTS snapshots (
                   id TEXT PRIMARY KEY,
                   kind TEXT NOT NULL,
                   created_at TEXT NOT NULL,
                   build TEXT NOT NULL,
                   envelope_json TEXT NOT NULL
                 );
                 CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
                   note_id UNINDEXED,
                   collection UNINDEXED,
                   title,
                   body,
                   tags
                 );
                 CREATE TABLE IF NOT EXISTS holiday_periods (
                   id TEXT PRIMARY KEY,
                   name TEXT NOT NULL,
                   start_date TEXT NOT NULL,
                   end_date TEXT NOT NULL,
                   auto_shift INTEGER NOT NULL DEFAULT 1,
                   spread_load INTEGER NOT NULL DEFAULT 1,
                   rev INTEGER NOT NULL DEFAULT 1,
                   upd TEXT NOT NULL DEFAULT '',
                   del INTEGER NOT NULL DEFAULT 0
                 );
                 CREATE INDEX IF NOT EXISTS idx_holiday_dates ON holiday_periods(start_date, end_date);";

            let check_conn = |p: &std::path::Path| -> Result<Connection, String> {
                let c = Connection::open(p).map_err(|e| e.to_string())?;
                if let Err(e) = c.execute_batch(schema_sql) {
                    drop(c);
                    return Err(e.to_string());
                }
                let qc: String = match c.query_row("PRAGMA quick_check(1);", [], |r| r.get(0)) {
                    Ok(v) => v,
                    Err(e) => {
                        drop(c);
                        return Err(e.to_string());
                    }
                };
                if qc.trim().eq_ignore_ascii_case("ok") {
                    Ok(c)
                } else {
                    drop(c);
                    Err(format!("PRAGMA quick_check failed: {}", qc))
                }
            };

            let (conn, integrity_ok, integrity_error, quarantined_path) = match check_conn(&db_path) {
                Ok(c) => (c, true, None, None),
                Err(err_msg) => {
                    let ts = std::time::SystemTime::now()
                        .duration_since(std::time::UNIX_EPOCH)
                        .map(|d| d.as_secs())
                        .unwrap_or(0);
                    let q_name = format!("landscape.corrupt.{}.sqlite", ts);
                    let q_path = data_dir.join(&q_name);
                    if db_path.exists() {
                        if let Err(e) = fs::rename(&db_path, &q_path) {
                            eprintln!("[Landscape] sqlite quarantine rename failed: {}", e);
                            let _ = fs::remove_file(&db_path);
                        }
                    }
                    for suffix in ["-wal", "-shm"] {
                        let sib = data_dir.join(format!("landscape.sqlite{}", suffix));
                        if sib.exists() {
                            if let Err(e) = fs::rename(&sib, data_dir.join(format!("{}{}", q_name, suffix))) {
                                eprintln!("[Landscape] sqlite {} quarantine rename failed: {}", suffix, e);
                                let _ = fs::remove_file(&sib);
                            }
                        }
                    }
                    let clean_c = check_conn(&db_path).map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
                    (
                        clean_c,
                        false,
                        Some(err_msg),
                        Some(q_path.to_string_lossy().to_string()),
                    )
                }
            };

            app.manage(DbState(Mutex::new(DbInner {
                conn,
                integrity_ok,
                integrity_error,
                quarantined_path,
            })));

            let builder = WebviewWindowBuilder::new(
                app,
                "quick-capture",
                WebviewUrl::App("index.html?window=capture".into()),
            )
            .title("Landscape Quick Capture")
            .inner_size(660.0, 250.0)
            .decorations(false)
            .always_on_top(true)
            .visible(false)
            .skip_taskbar(true)
            .resizable(false)
            .center();
            #[cfg(target_os = "macos")]
            let builder = builder.visible_on_all_workspaces(true);
            let _ = builder.build();

            let initial_status = apply_quick_capture_shortcut(&app.handle(), Some(DEFAULT_SHORTCUT.to_string()));
            let sc_state = app.state::<ShortcutCfgState>();
            if let Ok(mut guard) = sc_state.0.lock() {
                *guard = initial_status;
            };
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            open_note_window,
            set_window_dirty,
            force_close_window,
            storage_bootstrap,
            storage_upsert_batch,
            storage_search_notes,
            storage_save_snapshot,
            storage_wipe,
            configure_quick_capture_shortcut,
            get_quick_capture_shortcut_status,
            set_quick_capture_pinned,
            hide_quick_capture,
            resize_quick_capture,
            compute_kernel_exec
        ])
        .on_window_event(|window, event| {
            let label = window.label().to_string();
            match event {
                WindowEvent::Focused(false) => {
                    if label == "quick-capture" {
                        let allow_hide = {
                            let state = window.state::<QuickCaptureGuardState>();
                            state
                                .0
                                .lock()
                                .map(|g| !g.pinned && now_ms().saturating_sub(g.last_summoned_ms) >= 220)
                                .unwrap_or(true)
                        };
                        if allow_hide {
                            let _ = window.hide();
                        }
                    }
                }
                WindowEvent::CloseRequested { api, .. } => {
                    if label == "quick-capture" {
                        api.prevent_close();
                        let _ = window.hide();
                        return;
                    }
                    let state = window.state::<DirtyWindows>();
                    let is_dirty = state
                        .0
                        .lock()
                        .map(|set| set.contains(&label))
                        .unwrap_or(false);
                    if is_dirty {
                        api.prevent_close();
                        if let Some(wv) = window.app_handle().get_webview_window(&label) {
                            let _ = wv.eval("window.__onTauriCloseRequested && window.__onTauriCloseRequested()");
                        }
                    }
                }
                WindowEvent::Destroyed => {
                    let state = window.state::<DirtyWindows>();
                    if let Ok(mut set) = state.0.lock() {
                        set.remove(&label);
                    };
                }
                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Landscape");
}
