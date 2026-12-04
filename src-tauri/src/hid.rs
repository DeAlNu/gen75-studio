//! Raw HID access to the keyboard. Only the VIA interface (usage page 0xFF60, usage 0x61)
//! can be opened, and only VIA commands on the allowlist are sent.

use std::ffi::CString;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;

use hidapi::{HidApi, HidDevice};
use serde::Serialize;
use tauri::ipc::Channel;
use tauri::State;

const USAGE_PAGE: u16 = 0xff60;
const USAGE: u16 = 0x61;
const REPORT_SIZE: usize = 32;
const READ_TIMEOUT_MS: i32 = 100;

/// Must match ALLOWED_COMMANDS in src/core/via/commands.ts (checked by test/native.test.ts).
const ALLOWED_COMMANDS: [u8; 15] = [
    0x01, 0x02, 0x04, 0x05, 0x07, 0x08, 0x09, 0x0c, 0x0d, 0x0e, 0x0f, 0x11, 0x12, 0x14, 0x15,
];

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceInfo {
    path: String,
    product: String,
    vendor_id: u16,
    product_id: u16,
}

#[derive(Clone, Serialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum HidEvent {
    Report { data: Vec<u8> },
    Closed,
}

struct Connection {
    id: u32,
    writer: HidDevice,
    stop: Arc<AtomicBool>,
}

impl Drop for Connection {
    fn drop(&mut self) {
        self.stop.store(true, Ordering::Relaxed);
    }
}

#[derive(Default)]
pub struct HidState {
    api: Mutex<Option<HidApi>>,
    current: Mutex<Option<Connection>>,
    next_id: AtomicU32,
}

fn text<E: std::fmt::Display>(error: E) -> String {
    error.to_string()
}

/// One HidApi for the whole app: creating it walks every HID device, so that happens once.
fn context(slot: &mut Option<HidApi>) -> Result<&mut HidApi, String> {
    if slot.is_none() {
        *slot = Some(HidApi::new().map_err(text)?);
    }
    slot.as_mut().ok_or_else(|| "HID is not available".to_string())
}

fn matching(api: &mut HidApi, vendor_id: u16, product_id: u16) -> Result<Vec<DeviceInfo>, String> {
    api.reset_devices().map_err(text)?;
    api.add_devices(vendor_id, product_id).map_err(text)?;
    Ok(api
        .device_list()
        .filter(|d| d.usage_page() == USAGE_PAGE && d.usage() == USAGE)
        .map(|d| DeviceInfo {
            path: d.path().to_string_lossy().into_owned(),
            product: d.product_string().unwrap_or("Keyboard").to_string(),
            vendor_id: d.vendor_id(),
            product_id: d.product_id(),
        })
        .collect())
}

/// An outgoing report is report ID 0 followed by 32 data bytes.
fn outgoing(report: &[u8]) -> Result<[u8; REPORT_SIZE + 1], String> {
    if report.len() != REPORT_SIZE {
        return Err(format!("a report must be {REPORT_SIZE} bytes"));
    }
    if !ALLOWED_COMMANDS.contains(&report[0]) {
        return Err(format!("command 0x{:02x} is not allowed", report[0]));
    }
    let mut buffer = [0u8; REPORT_SIZE + 1];
    buffer[1..].copy_from_slice(report);
    Ok(buffer)
}

fn read_loop(reader: HidDevice, stop: Arc<AtomicBool>, events: Channel<HidEvent>) {
    let mut buffer = [0u8; 64];
    while !stop.load(Ordering::Relaxed) {
        match reader.read_timeout(&mut buffer, READ_TIMEOUT_MS) {
            Ok(0) => continue,
            Ok(n) => {
                let data = buffer[..n.min(REPORT_SIZE)].to_vec();
                if events.send(HidEvent::Report { data }).is_err() {
                    break;
                }
            }
            Err(_) => {
                // unplugged; after a close() from the app there is nothing to report
                if !stop.load(Ordering::Relaxed) {
                    let _ = events.send(HidEvent::Closed);
                }
                break;
            }
        }
    }
}

#[tauri::command(async)]
pub fn hid_list(
    state: State<'_, HidState>,
    vendor_id: u16,
    product_id: u16,
) -> Result<Vec<DeviceInfo>, String> {
    let mut slot = state.api.lock().map_err(text)?;
    matching(context(&mut slot)?, vendor_id, product_id)
}

#[tauri::command(async)]
pub fn hid_open(
    state: State<'_, HidState>,
    vendor_id: u16,
    product_id: u16,
    path: String,
    events: Channel<HidEvent>,
) -> Result<u32, String> {
    let mut slot = state.api.lock().map_err(text)?;
    let api = context(&mut slot)?;
    if !matching(api, vendor_id, product_id)?.iter().any(|d| d.path == path) {
        return Err("device not found".into());
    }
    let c_path = CString::new(path).map_err(text)?;
    // two handles: one only reads, on its own thread, so a write never waits for a read
    let reader = api.open_path(&c_path).map_err(text)?;
    let writer = api.open_path(&c_path).map_err(text)?;
    drop(slot);
    let stop = Arc::new(AtomicBool::new(false));
    let id = state.next_id.fetch_add(1, Ordering::Relaxed) + 1;

    let flag = Arc::clone(&stop);
    thread::spawn(move || read_loop(reader, flag, events));

    let mut current = state.current.lock().map_err(text)?;
    *current = Some(Connection { id, writer, stop });
    Ok(id)
}

#[tauri::command(async)]
pub fn hid_send(state: State<'_, HidState>, id: u32, report: Vec<u8>) -> Result<(), String> {
    let buffer = outgoing(&report)?;
    let current = state.current.lock().map_err(text)?;
    match current.as_ref() {
        Some(c) if c.id == id => c.writer.write(&buffer).map(|_| ()).map_err(text),
        _ => Err("the device is already disconnected".into()),
    }
}

#[tauri::command(async)]
pub fn hid_close(state: State<'_, HidState>, id: u32) -> Result<(), String> {
    let mut current = state.current.lock().map_err(text)?;
    if current.as_ref().is_some_and(|c| c.id == id) {
        *current = None;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn report(command: u8) -> Vec<u8> {
        let mut r = vec![0u8; REPORT_SIZE];
        r[0] = command;
        r
    }

    #[test]
    fn prefixes_report_id_zero() {
        let out = outgoing(&report(0x01)).unwrap();
        assert_eq!(out.len(), REPORT_SIZE + 1);
        assert_eq!(out[0], 0);
        assert_eq!(out[1], 0x01);
    }

    #[test]
    fn rejects_dangerous_commands() {
        // keymap reset, EEPROM reset, bootloader jump, macro reset, keymap buffer write
        for command in [0x06, 0x0a, 0x0b, 0x10, 0x13] {
            assert!(outgoing(&report(command)).is_err(), "0x{command:02x} was accepted");
        }
    }

    #[test]
    fn rejects_wrong_length() {
        assert!(outgoing(&[0x01]).is_err());
        assert!(outgoing(&[0u8; 33]).is_err());
    }
}
