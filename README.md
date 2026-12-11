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
- 🖥️ Compartilhamento de tela, com **áudio do sistema** quando o navegador suporta
- 👥 Várias pessoas na mesma sala
- 🟢 Indicador de quem está falando
- 🔊 Volume individual para cada amigo
- 🌙 Interface escura
- 📦 Zero dependências: um executável único, ou `node server.js`

## Download (sem instalar nada)

Baixe na página de [**Releases**](../../releases/latest):

| Sistema | Arquivo |
|---|---|
| Windows 10/11 (64-bit) | `SalaDeVoz-Windows.zip` |
| Mac com chip Apple (M1/M2/M3/M4) | `SalaDeVoz-Mac.zip` |

Extraia e dê dois cliques. Abre uma janela com os endereços e o navegador em `http://localhost:3000`.
Use **Chrome** ou **Edge**.

Na primeira vez aparecem avisos, porque o programa não tem assinatura paga:
- **Windows:** "O Windows protegeu o computador" → **Mais informações → Executar assim mesmo**. No Firewall, marque **Redes privadas e públicas**.
- **Mac:** botão direito no arquivo → **Abrir**. Se não funcionar: **Ajustes do Sistema → Privacidade e Segurança → Abrir Mesmo Assim**.

## Como conectar

1. **Todos** abrem o programa no próprio computador e usam `http://localhost:3000`.
2. **Um** de vocês é o **anfitrião**: entra na sala com o campo *Endereço do anfitrião* vazio.
   A janela do programa mostra o endereço dele, por exemplo:
   ```
   26.10.20.30:3000      Radmin VPN
   192.168.1.50:3000     Rede local
   ```
3. Os **amigos** digitam esse endereço no campo *Endereço do anfitrião*, usam **o mesmo nome de sala** e entram.

| Onde vocês estão | O que usar |
|---|---|
| Mesmo Wi-Fi | IP local do anfitrião (`192.168.x.x:3000`) |
| Casas diferentes, todos no Windows | [Radmin VPN](https://www.radmin-vpn.com/) (IP `26.x.x.x`) |
| Casas diferentes, com Mac no grupo | [Tailscale](https://tailscale.com/download) (IP `100.x.x.x`) ou [ZeroTier](https://www.zerotier.com/download/) |

**Todos precisam estar na mesma rede ou VPN**, não só o anfitrião, porque a voz vai direto entre os computadores.

O passo a passo completo, com Firewall, permissões do Mac e problemas comuns, está no [**LEIA-ME.md**](LEIA-ME.md).

### Áudio ao compartilhar a tela

Na janela de escolha do navegador, ligue **"Compartilhar áudio do sistema"** (Tela inteira) ou **"Compartilhar áudio da guia"** (Guia).
Compartilhar uma **Janela** nunca envia som. No Mac, a opção que garante som é compartilhar uma **guia** do Chrome.

## Por que todo mundo roda o programa?

O navegador só libera o microfone em páginas `https://` ou em `localhost`.
Com cada um rodando o programa no próprio PC e abrindo `localhost`, tudo funciona sem certificados.
O programa local de cada amigo só serve a página. A sala fica no PC do anfitrião.

## Rodar pelo código-fonte

Requer [Node.js](https://nodejs.org) 18+. Não há dependências para instalar.

```bash
node server.js --open
```

Ou use os atalhos `Iniciar (Windows).bat` / `Iniciar (Mac).command`. Para outra porta: `PORT=4000 node server.js`.

### Gerar os executáveis

Usa o [Bun](https://bun.sh) para empacotar tudo num arquivo só:

```bash
npx bun build.js
```

O resultado sai em `dist/`: `SalaDeVoz-Windows.exe` e `SalaDeVoz-Mac`.

## Como funciona

```
 PC do anfitrião                       PC do amigo
┌───────────────────┐   sinalização   ┌───────────────────┐
│ server.js (sala)  │◄────────────────│ navegador         │
│ navegador         │   (HTTP + SSE)  │ localhost:3000    │
└─────────┬─────────┘                 └─────────┬─────────┘
          │      voz + tela (WebRTC, P2P)       │
          └─────────────────────────────────────┘
```

### Estrutura

```
server.js            ponto de entrada do servidor (rotas e inicialização)
src/
  rooms.js           salas e sinalização (SSE + POST)
  static.js          serve a página (ou a versão embutida no executável)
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
    meters.js        indicador de quem está falando
    ui.js            desenho da interface
    state.js         estado compartilhado
    config.js        ajustes (STUN, tempos)
    icons.js, utils.js
build.js             gera os executáveis com Bun
```

- O servidor usa só o Node, sem dependências. Ele serve a página e repassa a sinalização WebRTC (ofertas, respostas e candidatos ICE) por Server-Sent Events.
- O cliente usa módulos ES nativos do navegador, sem bundler.
- Sem STUN/TURN por padrão: na mesma rede ou VPN, os endereços locais bastam.

## Limitações

- Malha P2P: funciona bem com até cerca de **6 a 8 pessoas**. Quem compartilha a tela envia uma cópia para cada amigo, então o upload pesa.
- Sem senha de sala: qualquer pessoa que alcance o PC do anfitrião pela rede ou VPN e saiba o nome da sala pode entrar.
- Pela internet aberta, sem VPN, exige redirecionar portas e ativar STUN em `public/js/config.js`, e pode falhar em CGNAT.

## Licença

[MIT](LICENSE)
