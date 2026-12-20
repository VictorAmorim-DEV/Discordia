//! Servidor sem janela, para deixar ligado 24h (opcional).
//! Uso: discordia-server --porta 7777 --dados ./dados-servidor --nome "Meu servidor"

use std::path::PathBuf;

#[tokio::main]
async fn main() {
    let args: Vec<String> = std::env::args().collect();
    let get = |k: &str| args.iter().position(|a| a == k).and_then(|i| args.get(i + 1)).cloned();
    let port: u16 = get("--porta").and_then(|p| p.parse().ok()).unwrap_or(7777);
    let dir = PathBuf::from(get("--dados").unwrap_or_else(|| "dados-servidor".into()));
    let name = get("--nome").unwrap_or_else(|| "Servidor do Discórdia".into());
    let ui = get("--ui").map(PathBuf::from);

    match discordia_server::start(discordia_server::Config { data_dir: dir.clone(), port, name, ui_dir: ui }).await {
        Ok(h) => {
            println!("Servidor \"{}\" rodando na porta {}", h.name, h.port);
            println!("Dados em: {}", dir.display());
            println!("Convite: SEU_IP:{}/{}", h.port, h.invite_key);
            println!("Chave de dono (não compartilhe): {}", h.owner_token);
            tokio::signal::ctrl_c().await.ok();
            println!("Encerrando...");
        }
        Err(e) => {
            eprintln!("Erro: {e}");
            std::process::exit(1);
        }
    }
}
