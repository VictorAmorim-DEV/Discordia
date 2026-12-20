# Discórdia

Um app no estilo Discord para você e seus amigos, **sem depender de nenhuma empresa**: o servidor roda no seu computador, com a sua internet.

- Conta só com **nome e idade**, salva no computador
- **Servidores** na barra da esquerda, com **canais de texto e de voz**, como no Discord
- Chat com histórico salvo, imagens e vídeos com prévia, links, **negrito**, `código`
- **Arquivos de qualquer tamanho** (o limite é o espaço no HD de quem hospeda), com barra de progresso
- **Chamada em grupo** (até 10 pessoas por canal de voz), **câmera**, **transmissão de tela** (até 1080p 60fps) com som do PC
- Borda verde em quem está falando, volume de cada amigo separado, ensurdecer, tela cheia
- O dono do servidor cria, renomeia e apaga canais e renomeia o servidor

---

## 1. Gerar o instalador (.exe), de graça, sem instalar nada

O GitHub compila o app para você nos computadores dele.

1. Crie uma conta grátis em **github.com**.
2. Clique em **New repository**, dê um nome (ex.: `discordia`) e crie.
3. Na página do repositório, clique em **uploading an existing file** e arraste **todo o conteúdo** desta pasta (inclusive a pasta `.github`). Clique em **Commit changes**.
   - Se a pasta `.github` não for junto (o Windows às vezes esconde pastas que começam com ponto), crie o arquivo pelo site: **Add file → Create new file**, nome `.github/workflows/build.yml`, e cole o conteúdo do arquivo.
4. Vá na aba **Actions**, clique em **Gerar instalador** → **Run workflow**. Leva uns 15 minutos.
5. Quando terminar, vá em **Releases** (lado direito da página do repositório). Lá está o **`Discordia_1.0.0_x64-setup.exe`**.

**O link dessa página de Releases é o que você manda para os amigos baixarem.**

> Na primeira vez, o Windows pode mostrar "O Windows protegeu o computador", porque o app não tem assinatura paga. Clique em **Mais informações → Executar assim mesmo**.

### Alternativa: compilar no seu próprio PC
Instale o **Rust** (rustup.rs) e o **Node.js** (nodejs.org). Na pasta do projeto, rode:
```
npm install
npm run build
```
O instalador fica em `target\release\bundle\nsis\`.

---

## 2. Hospedar o servidor no seu PC

1. Abra o Discórdia, crie sua conta e clique em **+ → Criar meu servidor**.
2. Quando o Windows perguntar sobre o **Firewall**, clique em **Permitir** (marque "redes privadas" e "públicas").
3. Aparece a tela de **convites**. Copie o convite certo (veja abaixo) e mande para os amigos.
4. Os amigos instalam o Discórdia, criam a conta e vão em **+ → Entrar com convite**.

O servidor liga sozinho toda vez que você abre o Discórdia. Ele fica no ar **enquanto o app estiver aberto no seu PC**. Mensagens, canais e arquivos ficam salvos em
`%APPDATA%\com.discordia.app\servidor` (Configurações → Meu servidor → Abrir pasta dos dados). Faça backup dessa pasta se quiser.

### Qual convite mandar? (o mais importante)

Seus amigos precisam conseguir "chegar" no seu PC pela internet. Há dois jeitos:

#### Jeito A: Radmin VPN (recomendado, mais fácil, grátis)
Funciona em qualquer internet, sem mexer no roteador, e a conexão fica criptografada.
1. Você e os amigos instalam o **Radmin VPN** (radmin-vpn.com).
2. Você clica em **Rede → Criar rede**, escolhe nome e senha.
3. Os amigos clicam em **Rede → Entrar na rede** com esse nome e senha.
4. No Discórdia, mande o convite da linha **RADMIN VPN** (começa com `26.`).

(Tailscale e ZeroTier funcionam do mesmo jeito; o Discórdia mostra o convite de cada um.)

#### Jeito B: IP público + liberar a porta no roteador
1. Entre na configuração do roteador e crie um **redirecionamento de porta** (port forwarding): porta **7777**, protocolo **TCP**, para o IP do seu PC (aparece no convite "Rede local").
2. Mande o convite da linha **INTERNET**.

Problemas comuns desse jeito:
- **CGNAT**: muitas operadoras no Brasil não dão um IP público só seu. Se o IP que aparece no roteador (WAN) for diferente do IP do convite "Internet", você está em CGNAT e o Jeito B não funciona. Peça um IP público para a operadora (algumas cobram) ou use o Jeito A.
- **O IP muda**: quase todo IP residencial muda de tempos em tempos. Use um nome grátis do **DuckDNS** (duckdns.org) e mande o convite trocando o IP pelo nome, ex.: `meuserver.duckdns.org:7777/SUA_CHAVE`.

### A chave do convite é a senha do servidor
A parte depois da `/` no convite é a chave. Quem tiver o convite entra. Não poste em lugar público.

---

## 3. Como funcionam as chamadas (e o limite delas)

Voz, câmera e tela vão **direto de um amigo para o outro** (cada um manda para cada um), criptografados. O seu PC só "apresenta" as pessoas. Por isso não pesa no servidor, mas pesa no **upload** de quem transmite:

| Transmissão para 5 amigos | Upload necessário |
| --- | --- |
| Só voz | ~0,5 Mbps |
| Câmera | ~3 a 6 Mbps |
| Tela 1080p 30fps | ~20 Mbps |
| Tela 1080p 60fps | ~30 Mbps |

Se travar, escolha **720p** ao lado do botão de tela.

Se algum amigo entrar na chamada mas ficar em "conectando..." para sempre, a rede dele está bloqueando a conexão direta. Com o Radmin VPN isso quase nunca acontece. Sem ele, dá para configurar um servidor **TURN** no arquivo `servidor\state.json`, no campo `ice_servers`.

---

## 4. Servidor sem janela (opcional)

Para deixar o servidor ligado 24h sem abrir o app (num PC velho, por exemplo), use o `discordia-server.exe`, que também está nos Releases:
```
discordia-server.exe --porta 7777 --dados C:\discordia-dados --nome "Meu servidor"
```
Ele mostra o convite e a "chave de dono". Para você entrar como dono, cole no app o convite com a chave de dono no final: `SEU_IP:7777/CHAVE/CHAVE_DE_DONO`. Para os amigos, mande só `SEU_IP:7777/CHAVE`.

---

## Estrutura do projeto
- `ui/`: a interface (HTML, CSS e JavaScript)
- `src-tauri/`: o app Tauri (Rust): salva a conta, liga o servidor, envia e baixa arquivos grandes
- `server/`: o servidor (Rust): contas, canais, mensagens, arquivos, organização das chamadas
- `.github/workflows/build.yml`: a receita que gera o instalador no GitHub
