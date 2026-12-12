#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashSet;
use std::sync::Mutex;
use tauri::{Manager, State, WebviewUrl, WebviewWindowBuilder, WindowEvent};

struct DirtyWindows(Mutex<HashSet<String>>);

fn sanitize_label(raw: &str) -> String {
    let cleaned: String = raw
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .collect();
    format!("note-{}", if cleaned.is_empty() { "untitled".to_string() } else { cleaned })
}

#[tauri::command]
fn open_note_window(app: tauri::AppHandle, note_id: String, title: String) -> Result<String, String> {
    let label = sanitize_label(&note_id);
    if let Some(existing) = app.get_webview_window(&label) {
        existing.set_focus().map_err(|e| e.to_string())?;
        return Ok(label);
    }
    let url = format!("index.html?window=note&noteId={}", note_id);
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
            if let WindowEvent::CloseRequested { api, .. } = event {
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
        })
        .run(tauri::generate_context!())
        .expect("error while running Landscape");
}
