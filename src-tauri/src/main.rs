#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use enigo::{Enigo, Settings, Keyboard}; // 👈 Keyboard trait imported
use tauri::command;
use std::{thread, time};

#[command]
fn type_text(text: String) {
    thread::spawn(move || {
        let mut enigo = match Enigo::new(&Settings::default()) {
            Ok(e) => e,
            Err(e) => {
                eprintln!("Enigo init failed: {}", e);
                return;
            }
        };

        // Allow time for window minimize & focus switch
        thread::sleep(time::Duration::from_millis(1000));

        // Character-by-character typing (most reliable)
        for ch in text.chars() {
            let s = ch.to_string();

            if let Err(e) = enigo.text(&s) {
                eprintln!("Failed to type '{}': {}", s, e);
            }

            thread::sleep(time::Duration::from_millis(60));
        }
    });
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![type_text])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
