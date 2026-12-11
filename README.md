# Sala de Voz

Chat de voz e compartilhamento de tela entre amigos, com visual escuro no estilo Discord.
**Sem servidor na nuvem, sem conta, sem mensalidade.** Funciona no Windows e no macOS.

Áudio e vídeo vão **direto de um computador para o outro** (P2P, via WebRTC).
Um dos amigos deixa o programa aberto no próprio PC para apresentar as pessoas umas às outras. Nenhuma voz ou imagem passa por ele.

## Por que este projeto existe

Em agosto de 2026, a **ANPD** (Autoridade Nacional de Proteção de Dados) determinou, como medida preventiva com base no
**ECA Digital** (Lei nº 15.211/2025), que o Discord suspendesse no Brasil o **Go Live** e recursos equivalentes de
transmissão de vídeo, **inclusive o compartilhamento de tela**. A medida passou a valer em 17/08/2026.

O Discord **não foi banido**: texto, servidores e chamadas de voz continuam funcionando. Mas compartilhar a tela com os amigos,
para jogar junto, assistir algo ou ajudar alguém com o PC, deixou de ser possível para usuários no Brasil.

A Sala de Voz é uma alternativa simples, feita para um grupo pequeno de amigos que se conhecem, conversarem e compartilharem a tela
usando a própria rede: o mesmo Wi-Fi ou uma VPN gratuita como Radmin VPN, Tailscale ou ZeroTier.

Fontes:
[Agência Gov](https://agenciagov.ebc.com.br/noticias/202608/em-medida-preventiva-anpd-determina-que-discord-suspenda-transmissoes-ao-vivo) ·
[Tecnoblog](https://tecnoblog.net/noticias/anpd-ordena-que-discorde-suspenda-transmissoes-ao-vivo-no-brasil/) ·
[Canaltech](https://canaltech.com.br/internet-e-redes-sociais/discord-suspende-transmissoes-ao-vivo-no-brasil-apos-ordem-da-anpd-entenda-o-que-muda)

> Este projeto não tem relação com o Discord. É uma ferramenta privada para conversar com pessoas que você já conhece:
> não há salas públicas, descoberta de usuários nem nenhum servidor central. Use com responsabilidade.

## Funcionalidades

- 🎤 Chat de voz com mutar/desmutar (atalho **Ctrl+Shift+M**) e ensurdecer
- 🖥️ Compartilhamento de tela com seletor de telas e janelas, e **áudio do sistema** no Windows
- 👥 Várias pessoas na mesma sala
- 🟢 Indicador de quem está falando
- 🔊 Volume individual para cada amigo
- 🌙 Interface escura, num app próprio (sem abrir o navegador)

---

## 1. Baixar e abrir

Baixe na página de [**Releases**](../../releases/latest) o arquivo do seu sistema:

| Sistema | Arquivo |
|---|---|
| Windows 10/11 (64-bit) | `SalaDeVoz-Windows.zip` → extraia a pasta e abra **`Sala de Voz.exe`** |
| Mac com chip Apple (M1/M2/M3/M4) | `SalaDeVoz-Mac.zip` → extraia e arraste **`Sala de Voz.app`** para **Aplicativos** |

No Windows, mantenha o `Sala de Voz.exe` **dentro da pasta extraída** (ele precisa dos outros arquivos).
Se quiser, crie um atalho para ele na Área de Trabalho.

**Primeira vez no Windows**
- "O Windows protegeu o computador" → **Mais informações → Executar assim mesmo**.
- No aviso do Firewall, marque **Redes privadas e Redes públicas** → **Permitir acesso**.

**Primeira vez no Mac**
- "Não pode ser aberto" → botão direito no app → **Abrir** → **Abrir**.
  Se não aparecer a opção: **Ajustes do Sistema → Privacidade e Segurança** → **Abrir Mesmo Assim**.
- Permita o **microfone** e, se perguntar, **aceitar conexões de entrada**.
- Ao compartilhar a tela pela primeira vez: **Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela** → ative a **Sala de Voz** e reabra o app.

Os avisos aparecem porque o app não tem assinatura paga da Microsoft/Apple.

## 2. Conectar os amigos

1. **Todos** abrem o app.
2. **Um** de vocês é o **anfitrião**: entra na sala com o campo *Endereço do anfitrião* vazio.
   A tela de entrada mostra o endereço dele, por exemplo:
   ```
   26.10.20.30:3000      Radmin VPN
   192.168.1.50:3000     Rede local
   ```
3. Os **amigos** digitam esse endereço no campo *Endereço do anfitrião*, usam **o mesmo nome de sala** e entram.

O app do anfitrião precisa ficar aberto enquanto a sala estiver em uso.
**Todos precisam estar na mesma rede ou VPN**, não só o anfitrião, porque a voz vai direto entre os computadores.

| Onde vocês estão | O que usar | IP começa com |
|---|---|---|
| Mesmo Wi-Fi | nada, só o IP local | `192.168.` / `10.` |
| Casas diferentes, todos no Windows | Radmin VPN | `26.` |
| Casas diferentes, com Mac no grupo | Tailscale ou ZeroTier | `100.` (Tailscale) |

<details>
<summary><b>Radmin VPN</b> (só Windows)</summary>

1. O anfitrião cria uma rede no [Radmin VPN](https://www.radmin-vpn.com/) (**Rede → Criar rede**) com nome e senha.
2. Os amigos entram nela (**Rede → Entrar numa rede existente**).
3. Use o IP do Radmin do anfitrião (começa com `26.`) + `:3000`.

O Windows costuma tratar a rede do Radmin como **Pública**: no Firewall, **todos** precisam permitir em **Redes públicas** também.
</details>

<details>
<summary><b>Tailscale</b> (Windows e Mac)</summary>

1. Todos instalam o [Tailscale](https://tailscale.com/download).
2. O anfitrião cria a conta (pode entrar com Google/Microsoft/Apple).
3. O anfitrião convida os amigos em [login.tailscale.com/admin/users](https://login.tailscale.com/admin/users) → **Invite users**.
4. Cada amigo aceita o convite e fica **Connected**.
5. Use o IP do Tailscale do anfitrião (começa com `100.`) + `:3000`, ou o nome da máquina (MagicDNS), por exemplo `pc-do-anfitriao:3000`.

Prefira **convidar todos para a mesma rede** em vez de compartilhar só o PC do anfitrião (Share):
com Share, os amigos falam com o anfitrião, mas talvez não entre si.
</details>

<details>
<summary><b>ZeroTier</b> (Windows e Mac)</summary>

1. Todos instalam o [ZeroTier](https://www.zerotier.com/download/).
2. O anfitrião cria uma rede em [my.zerotier.com](https://my.zerotier.com) e copia o **Network ID**.
3. Todos entram com esse ID (ícone do ZeroTier → **Join New Network**).
4. O anfitrião autoriza cada um no site (**Auth**).
5. Use o IP do ZeroTier do anfitrião + `:3000`.
</details>

## 3. Usando a sala

| Botão | O que faz |
|---|---|
| 🎤 Microfone | Muta / desmuta. Atalho: **Ctrl+Shift+M** (Mac: **Cmd+Shift+M**) |
| 🎧 Fone | Ensurdecer: você para de ouvir e fica mutado |
| 🖥️ Tela | Abre o seletor: escolha uma **tela** ou **janela** (verde = compartilhando). Clique de novo para parar |
| 📞 Vermelho | Sair da sala |

- **Borda verde** em volta de alguém = essa pessoa está falando.
- **Volume individual**: passe o mouse no cartão de um amigo e use a barrinha "vol".
- **Tela grande**: clique duas vezes na tela compartilhada (tela cheia) ou use o botão "Destacar".

### Áudio ao compartilhar a tela

- **Windows:** deixe marcada a opção **"Compartilhar áudio do sistema"** no seletor. Todo o som do PC vai junto.
- **Mac:** o app não consegue enviar o som do computador (limitação do macOS para apps sem assinatura).
  Se precisar mostrar algo com som pelo Mac, use o [modo navegador](#modo-navegador-sem-o-app) no Chrome
  e compartilhe uma **guia** com **"Compartilhar áudio da guia"** marcado.

## Problemas comuns

**"Não consegui falar com o anfitrião"**
- O anfitrião está com o app aberto?
- O endereço termina com `:3000`?
- Teste a rede: no navegador do amigo, abra `http://IP-DO-ANFITRIÃO:3000/info`. Se aparecer um texto com `"addresses"`, a rede está ok.
- Windows: o Firewall pode estar bloqueando. Vá em **Painel de Controle → Firewall do Windows → Permitir um aplicativo** e marque
  **Sala de Voz** em **Privada** e **Pública**. Se não estiver na lista: **Permitir outro aplicativo** → escolha o `Sala de Voz.exe`.

**Entra na sala, mas não ouve ninguém / aparece "conectando…" ou "falhou"**
- Todos precisam estar na **mesma rede ou na mesma VPN**, não só o anfitrião.
- Confira o Firewall de **todos** (item acima).

**Microfone não funciona**
- Windows: **Configurações → Privacidade → Microfone** → permita apps da área de trabalho.
- Mac: **Ajustes do Sistema → Privacidade e Segurança → Microfone** → ative a **Sala de Voz**.

**Seletor de tela vazio no Mac**
- **Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela** → ative a **Sala de Voz** e reabra o app.

**Eco ou microfonia**
- Use fone de ouvido. O cancelamento de eco já está ligado.

**"Porta ocupada" ao abrir**
- Outro programa está usando a porta 3000. Feche-o e abra a Sala de Voz de novo.

## Limitações

- Malha P2P: funciona bem com até cerca de **6 a 8 pessoas**. Quem compartilha a tela envia uma cópia para cada amigo, então o upload pesa.
- Sem senha de sala: qualquer pessoa que alcance o PC do anfitrião pela rede ou VPN e saiba o nome da sala pode entrar.
- Pela internet aberta, sem VPN, exige redirecionar portas e ativar STUN em `public/js/config.js`, e pode falhar em CGNAT.

---

## Para desenvolvedores

Requer [Node.js](https://nodejs.org) 18+.

```bash
npm install          # instala Electron e electron-builder
npm start            # abre o app
npm run web          # modo navegador (sem o app), em http://localhost:3000
npm run dist         # gera release/SalaDeVoz-Mac.zip e release/SalaDeVoz-Windows.zip
```

`npm run dist` gera as duas versões a partir de um Mac. No Windows, use `npm run dist:win`.

### Modo navegador (sem o app)

`node server.js --open` sobe o servidor e abre a página no navegador padrão. Não precisa de `npm install`.
Nesse modo, cada pessoa roda o servidor no próprio PC e abre `http://localhost:3000`,
porque o navegador só libera o microfone em `localhost` ou `https://`.

### Como funciona

```
 PC do anfitrião                       PC do amigo
┌───────────────────┐   sinalização   ┌───────────────────┐
│ app               │◄────────────────│ app               │
│  └ servidor :3000 │   (HTTP + SSE)  │                   │
└─────────┬─────────┘                 └─────────┬─────────┘
          │      voz + tela (WebRTC, P2P)       │
          └─────────────────────────────────────┘
```

- O app (Electron) sobe um servidor local na porta 3000 e abre a página dele numa janela própria.
- O servidor usa só o Node, sem dependências. Ele serve a página e repassa a sinalização WebRTC (ofertas, respostas e candidatos ICE) por Server-Sent Events.
- O compartilhamento de tela passa pelo `desktopCapturer` do Electron e pelo seletor próprio (`public/js/picker.js`).
- Sem STUN/TURN por padrão: na mesma rede ou VPN, os endereços locais bastam.

### Estrutura

```
electron/
  main.js            processo principal: sobe o servidor, abre a janela, atende o compartilhar tela
  preload.js         ponte segura entre a página e o app (window.desktop)
server.js            modo navegador (linha de comando)
src/
  server.js          cria o servidor HTTP
  rooms.js           salas e sinalização (SSE + POST)
  static.js          serve a página
  network.js         IPs da máquina (Radmin/Tailscale/ZeroTier/rede local)
  http.js            CORS, respostas e log
public/
  index.html, style.css
  js/
    main.js          ponto de entrada do cliente (liga botões e eventos)
    room.js          entrar e sair da sala
    signaling.js     conversa com o servidor do anfitrião
    peers.js         uma conexão WebRTC por pessoa (perfect negotiation)
    remote-media.js  áudio e vídeo recebidos
    controls.js      mutar, ensurdecer, compartilhar tela
    picker.js        seletor de tela (só no app)
    meters.js        indicador de quem está falando
    ui.js            desenho da interface
    state.js         estado compartilhado
    config.js        ajustes (STUN, tempos)
    icons.js, utils.js
```

## Licença

[MIT](LICENSE)
