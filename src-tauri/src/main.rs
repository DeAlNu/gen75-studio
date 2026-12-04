// no console window in release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod hid;

fn main() {
    tauri::Builder::default()
        .manage(hid::HidState::default())
        .invoke_handler(tauri::generate_handler![
            hid::hid_list,
            hid::hid_open,
            hid::hid_send,
            hid::hid_close
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Gen75 Studio");
}
