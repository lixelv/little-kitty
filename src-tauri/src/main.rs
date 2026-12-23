#[cfg(not(target_os = "macos"))]
compile_error!("only macOS for now: Windows needs its own Sensors and window");

mod panel;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_nspanel::init())
        .setup(|app| {
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            panel::open(app.handle(), (200., 200.))?;
            panel::set_click_through(app.handle(), false);
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("the app could not start");
}
