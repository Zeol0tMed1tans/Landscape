#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashSet;
use std::sync::Mutex;
use tauri::{Manager, State, WebviewUrl, WebviewWindowBuilder, WindowEvent};

struct DirtyWindows(Mutex<HashSet<String>>);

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

#[tauri::command]
async fn open_note_window(app: tauri::AppHandle, note_id: String, title: String) -> Result<String, String> {
    let label = sanitize_label(&note_id);
    if let Some(existing) = app.get_webview_window(&label) {
        existing.set_focus().map_err(|e| e.to_string())?;
        return Ok(label);
    }
    let url = format!("index.html?window=note&noteId={}", url_encode_component(&note_id));
    let win_title = if title.trim().is_empty() {
        "Landscape Note".to_string()
    } else {
        format!("{} — Landscape", title.trim())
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
    }
}

#[tauri::command]
fn force_close_window(window: tauri::WebviewWindow, state: State<'_, DirtyWindows>) -> Result<(), String> {
    if let Ok(mut set) = state.0.lock() {
        set.remove(window.label());
    }
    window.destroy().map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .manage(DirtyWindows(Mutex::new(HashSet::new())))
        .invoke_handler(tauri::generate_handler![
            open_note_window,
            set_window_dirty,
            force_close_window
        ])
        .on_window_event(|window, event| {
            match event {
                WindowEvent::CloseRequested { api, .. } => {
                    let state = window.state::<DirtyWindows>();
                    let is_dirty = state
                        .0
                        .lock()
                        .map(|set| set.contains(window.label()))
                        .unwrap_or(false);
                    if is_dirty {
                        api.prevent_close();
                        if let Some(wv) = window.app_handle().get_webview_window(window.label()) {
                            let _ = wv.eval("window.__onTauriCloseRequested && window.__onTauriCloseRequested()");
                        }
                    }
                }
                WindowEvent::Destroyed => {
                    let state = window.state::<DirtyWindows>();
                    if let Ok(mut set) = state.0.lock() {
                        set.remove(window.label());
                    };
                }
                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Landscape");
}
