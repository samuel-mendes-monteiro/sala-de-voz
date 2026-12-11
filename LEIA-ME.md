# Sala de Voz

Voz e compartilhamento de tela entre amigos, estilo Discord, **sem servidor pago e sem nuvem**.

- Áudio e vídeo vão **direto de um PC para o outro** (P2P, WebRTC).
- Um amigo (o **anfitrião**) deixa o programa aberto. Ele só apresenta as pessoas umas às outras. Nenhuma voz ou imagem passa por ele.
- Funciona no **Windows** e no **macOS**. Não precisa instalar nada além do Node.js.

---

## Como funciona (resumo de 10 segundos)

1. **Todo mundo** instala o Node.js e abre o programa no próprio PC.
2. **Todo mundo** usa o navegador em `http://localhost:3000`.
3. **Um** de vocês é o anfitrião. Os outros digitam o endereço dele na tela de entrada.
4. Para os PCs se enxergarem pela internet, use **Tailscale** (grátis). No mesmo Wi-Fi não precisa.

> Por que todo mundo roda o programa? O navegador só libera o microfone em páginas `localhost` (ou HTTPS).
> Rodando no seu PC, você abre `localhost` e tudo funciona sem certificados.

---

## Jeito fácil: executável pronto (sem instalar nada)

Mande para cada amigo o arquivo do sistema dele:

| Sistema | Arquivo |
|---|---|
| Windows | `SalaDeVoz-Windows.zip` → extraia e abra `SalaDeVoz-Windows.exe` |
| Mac (M1/M2/M3/M4) | `SalaDeVoz-Mac.zip` → extraia e abra `SalaDeVoz-Mac` |

Dois cliques: abre uma janela preta com os endereços e o navegador em `http://localhost:3000`.
Depois é só seguir o **Passo 4** (conectar os amigos).

Primeira vez apenas:
- **Windows:** "O Windows protegeu o computador" → **Mais informações → Executar assim mesmo**. Firewall → **Permitir acesso**.
- **Mac:** "não pode ser aberto" → botão direito no arquivo → **Abrir** → **Abrir**.
  Se não aparecer a opção: **Ajustes do Sistema → Privacidade e Segurança** → role até o aviso do `SalaDeVoz-Mac` → **Abrir Mesmo Assim**.

Os avisos aparecem porque o programa não tem assinatura paga da Microsoft/Apple. O código-fonte completo está nesta pasta.

Para gerar os executáveis de novo (depois de mudar o código): `npx bun build.js` → saem em `dist/`.

Se preferir não usar o executável, siga os passos abaixo (com Node.js).

---

## Passo 1 — Instalar o Node.js (todo mundo, uma vez só)

1. Entre em **https://nodejs.org**.
2. Baixe a versão **LTS** (botão verde).
3. Instale clicando em "Avançar/Continuar" até o fim. Não precisa mudar nada.

Use **Google Chrome** ou **Microsoft Edge**. Eles têm o melhor suporte a compartilhar tela com áudio.

## Passo 2 — Pegar o programa (todo mundo)

Copie a pasta `sala-de-voz` inteira para o seu PC (por pendrive, Google Drive, zip no WhatsApp, etc.).

## Passo 3 — Abrir o programa

### Windows
- Dê dois cliques em **`Iniciar (Windows).bat`**.
- Vai abrir uma janela preta e o navegador. **Não feche a janela preta** enquanto estiver na sala.
- Se o Windows perguntar sobre o **Firewall**, marque **Redes privadas** e clique em **Permitir acesso**.
- Se aparecer "O Windows protegeu o computador", clique em **Mais informações → Executar assim mesmo**.

### Mac
- Dê dois cliques em **`Iniciar (Mac).command`**.
- Se o Mac bloquear ("não pode ser aberto"): clique com o **botão direito** no arquivo → **Abrir** → **Abrir**.
- Se o Mac perguntar se o `node` pode **aceitar conexões de entrada**, clique em **Permitir**.
- Na primeira vez que compartilhar a tela, o Mac pede permissão: **Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela** → ative o Chrome/Edge e reabra o navegador.

### Plano B (qualquer sistema)
Abra o Terminal (Mac) ou o Prompt de Comando (Windows) dentro da pasta e rode:

```bash
node server.js --open
```

O navegador abre em `http://localhost:3000`. Se não abrir, digite esse endereço você mesmo.

---

## Passo 4 — Conectar os amigos

### Opção A: todos na mesma casa / mesmo Wi-Fi
1. O **anfitrião** abre o programa. A janela preta mostra algo como:
   `192.168.0.10:3000   Rede local`
   O mesmo endereço aparece na tela de entrada, no quadro "Vai ser o anfitrião?".
2. O anfitrião entra na sala com o campo **Endereço do anfitrião vazio**.
3. Os amigos abrem o programa **no PC deles**, digitam `192.168.0.10:3000` no campo **Endereço do anfitrião**, usam **o mesmo nome de sala** e clicam em **Entrar**.

### Opção Radmin VPN (se todos já usam — só Windows)
O Radmin VPN não tem versão para Mac. Use esta opção só se todos estiverem no Windows.

1. O anfitrião cria uma rede no Radmin VPN (**Rede → Criar rede**) com nome e senha.
2. Os amigos entram nela (**Rede → Entrar numa rede existente**).
3. O anfitrião abre a Sala de Voz. A janela preta mostra o IP do Radmin, que começa com **26.**, por exemplo:
   `26.10.20.30:3000   Radmin VPN`
   (também aparece no próprio Radmin, ao lado do nome do PC).
4. Os amigos digitam `26.10.20.30:3000` no campo **Endereço do anfitrião**, a mesma sala, e entram.

> **Firewall:** o Windows costuma tratar a rede do Radmin como **Pública**. Quando o Firewall perguntar,
> marque **Redes privadas E Redes públicas**. Se já clicou só em "Privadas", veja "Problemas comuns" abaixo.
> Isso vale para **todos**, não só para o anfitrião, porque a voz vai direto entre os PCs.

### Opção B: cada um na sua casa — com Tailscale (grátis)
O Tailscale cria uma "rede local virtual" entre vocês pela internet. Não precisa abrir portas no roteador.

1. **Todo mundo** instala o Tailscale: **https://tailscale.com/download** (Windows e Mac).
2. O **anfitrião** cria a conta (pode entrar com Google/Microsoft/Apple).
3. O anfitrião convida os amigos: no painel **https://login.tailscale.com/admin/users** → **Invite users** (ou compartilha o PC dele em **Machines → ⋯ → Share**).
4. Cada amigo aceita o convite e entra no Tailscale. O ícone do Tailscale deve mostrar **Connected**.
5. O anfitrião abre a Sala de Voz. A janela preta mostra o IP do Tailscale, que começa com **100.**, por exemplo:
   `100.101.102.103:3000   Tailscale`
6. Os amigos digitam `100.101.102.103:3000` no campo **Endereço do anfitrião**, a mesma sala, e entram.

> Importante: os amigos **também** precisam estar no Tailscale, porque a voz vai direto entre todos.
> Se você "compartilhou só o PC do anfitrião" (Share), os amigos falam com o anfitrião, mas talvez não entre si.
> Para grupos de 3+, prefira **convidar todos para a mesma rede (Invite users)**.

### Opção C: ZeroTier (alternativa grátis)
1. Todos instalam o ZeroTier: **https://www.zerotier.com/download/**
2. O anfitrião cria uma rede em **https://my.zerotier.com** e copia o **Network ID**.
3. Todos entram na rede com esse ID (ícone do ZeroTier → **Join New Network**).
4. O anfitrião autoriza cada um no site (marcar **Auth**).
5. Use o IP que o ZeroTier deu ao anfitrião (aparece na janela preta como `ZeroTier`) + `:3000`.

---

## Usando a sala

| Botão | O que faz |
|---|---|
| 🎤 Microfone | Muta / desmuta. Atalho: **Ctrl+Shift+M** (Mac: **Cmd+Shift+M**) |
| 🎧 Fone | Ensurdecer: você para de ouvir e fica mutado |
| 🖥️ Tela | Compartilhar tela (verde = compartilhando). Clique de novo para parar |
| 📞 Vermelho | Sair da sala |

- **Borda verde** em volta de alguém = essa pessoa está falando.
- **Volume individual**: passe o mouse no cartão de um amigo e use a barrinha "vol".
- **Tela grande**: clique duas vezes na tela compartilhada (tela cheia) ou use o botão "Destacar".

### Áudio do sistema ao compartilhar tela
Na janela de escolha do navegador, marque **"Compartilhar áudio do sistema"** / **"Compartilhar áudio da guia"**.

| Sistema | Tela inteira | Janela | Guia do navegador |
|---|---|---|---|
| Windows (Chrome/Edge) | ✅ áudio do sistema | ❌ | ✅ |
| Mac (Chrome/Edge) | depende da versão do macOS/Chrome | ❌ | ✅ |

No Mac, se precisar mostrar um vídeo com som, o jeito mais garantido é abrir o vídeo numa **guia do Chrome** e compartilhar **essa guia**.

---

## Problemas comuns

**"Não consegui falar com o anfitrião"**
- O anfitrião está com o programa aberto (janela preta)?
- O endereço termina com `:3000`?
- No Tailscale, os dois aparecem como **Connected**? Teste: no navegador do amigo, abra `http://IP-DO-ANFITRIÃO:3000/info`. Se aparecer um texto com `"addresses"`, a rede está ok.
- Windows: o Firewall pode estar bloqueando o Node. Vá em **Painel de Controle → Firewall do Windows → Permitir um aplicativo** e marque **SalaDeVoz-Windows** (ou **Node.js**, se usa a versão com Node) em **Privada** e **Pública**. Se não estiver na lista, clique em **Permitir outro aplicativo** e escolha o `.exe`.

**Entra na sala, mas não ouve ninguém / aparece "conectando…" ou "falhou"**
- Todos precisam estar na **mesma rede ou na mesma VPN** (Tailscale/ZeroTier), não só o anfitrião.
- Permita o microfone quando o navegador pedir. Sem essa permissão, o navegador esconde o IP real e a conexão P2P pode falhar.

**Microfone não funciona**
- Abra sempre por `http://localhost:3000`. **Não** abra a página pelo IP do anfitrião na barra de endereço: o navegador bloqueia o microfone em `http://IP`.
- Mac: **Ajustes do Sistema → Privacidade e Segurança → Microfone** → ative o navegador.
- Clique no cadeado na barra de endereço → Microfone → Permitir.

**Eco ou microfonia**
Use fone de ouvido. O cancelamento de eco do navegador já está ligado, mas fone sempre ajuda.

**Porta 3000 ocupada**
Rode em outra porta e use essa porta no endereço (todos usam `:4000`, por exemplo):
- Mac: `PORT=4000 node server.js --open`
- Windows (Prompt de Comando): `set PORT=4000 && node server.js --open`

---

## Limites
- Conexão em malha (cada um conecta com todo mundo). Funciona bem até **~6–8 pessoas** em voz; com tela compartilhada, quem compartilha envia uma cópia para cada amigo, então conte com boa internet de upload.
- Sem senha de sala: qualquer pessoa que alcance o PC do anfitrião (mesmo Wi-Fi/mesma rede Tailscale) e saiba o nome da sala pode entrar. Use nomes de sala diferentes do óbvio.

## Arquivos
```
sala-de-voz/
├── server.js              servidor de sinalização (só Node.js, zero dependências)
├── package.json
├── Iniciar (Windows).bat  atalho para Windows
├── Iniciar (Mac).command  atalho para Mac
└── public/
    ├── index.html         interface
    ├── style.css          tema escuro
    └── app.js             voz, tela e conexões WebRTC
```
