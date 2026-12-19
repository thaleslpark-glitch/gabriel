# Montar Playlists (extensão do Chrome)

Cole uma lista de músicas, arraste arquivos ou pastas, ou puxe de outra playlist. A extensão procura cada música e monta a playlist no **Spotify**, no **YouTube** ou no **SoundCloud**, usando a conta que já está logada no seu Chrome.

## Instalar
1. Descompacte o zip numa pasta que você não vá apagar.
2. Abra `chrome://extensions`, ligue o **Modo do desenvolvedor** (canto superior direito).
3. Clique em **Carregar sem compactação** e escolha a pasta `montar-playlists`.
4. Fixe o ícone roxo na barra. Clicar nele abre a tela da extensão numa aba.

## Usar
1. **Suas músicas**: uma por linha, de preferência `Artista - Música`. Também aceita:
   - arrastar arquivos `.txt`, `.csv` (ex.: exportado do Exportify/TuneMyMusic), `.m3u`/`.m3u8`;
   - arrastar arquivos de música ou uma **pasta inteira** (usa o nome dos arquivos);
   - links de músicas do Spotify, YouTube ou SoundCloud (vira o nome da música);
   - link de uma playlist/álbum no campo "Puxar músicas" (copia de um serviço para outro);
   - botão direito numa página ou num texto selecionado → "Montar playlist…".
2. **Onde montar**: escolha o serviço, o nome e a privacidade.
3. **Procurar músicas**: confira a tabela. Linhas com "conferir" tiveram resultado duvidoso; troque pela lista suspensa ou desmarque.
4. **Criar playlist**: a playlist abre numa aba nova.

## Contas
- **YouTube / SoundCloud**: basta estar logado no site neste Chrome. A extensão abre o site numa aba em segundo plano e faz as buscas por lá.
- **Spotify**: primeiro tenta a sessão do `open.spotify.com` (deixe logado). Se o Spotify recusar, vá em ⚙ Configurações e siga os 3 passos para criar um app grátis em developer.spotify.com (o Spotify exige conta **Premium** para isso) e colar o Client ID.

## Limites
- SoundCloud: até 500 faixas por playlist.
- Spotify só libera as músicas de playlists suas ou colaborativas para "puxar". Para playlists de outras pessoas, use outro caminho (ex.: abrir no YouTube Music ou exportar com o Exportify).
- YouTube e SoundCloud usam a API interna dos sites. Se um dia mudarem algo, pode parar de funcionar até a extensão ser atualizada.
