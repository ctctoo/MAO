use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_shell::init())
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }

      // 获取主窗口并应用设置
      if let Some(window) = app.get_webview_window("main") {
        // 可以在这里从配置文件中读取设置并应用
        // 目前使用默认配置
      }

      Ok(())
    })
    .invoke_handler(tauri::generate_handler![set_window_decorations])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}

/// 设置窗口装饰模式
/// decorations: true = 系统标题栏，false = 无边框
#[tauri::command]
fn set_window_decorations(app: tauri::AppHandle, decorations: bool) -> Result<(), String> {
  if let Some(window) = app.get_webview_window("main") {
    window
      .set_decorations(decorations)
      .map_err(|e| e.to_string())?;
    Ok(())
  } else {
    Err("主窗口不存在".to_string())
  }
}
