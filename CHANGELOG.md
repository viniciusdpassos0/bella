# Changelog

## [3.0.0-alpha.5] - 2026-12-04
### Corrigido
- Modo violão: o acorde da mão esquerda agora é o da faixa roxa onde a mão está (estava invertido).

## [3.0.0-alpha.4] - 2026-12-04
Modo violão (etapa 1): tocar como se fosse o instrumento.
### Adicionado
- Seletor de instrumento: Pads ou Violão.
- Som de violão com 6 cordas independentes (corda dedilhada, Karplus-Strong).
- Acordes com desenhos reais de violão (ex.: Dó x32010, Sol 320003, Lá menor x02210), gerados para qualquer tom.
- Batida pela câmera: o indicador da mão direita cruzando a linha dourada toca as cordas; para baixo vai do grave ao agudo, para cima do agudo ao grave.
- A velocidade do movimento define a força e a rapidez do rasgado.
- Mão esquerda no "braço": perto do corpo é o acorde I, mais longe os graus seguintes.
- Sem câmera: escolha o acorde nos pads ou teclas 1-7 e toque com Espaço (para baixo) e B (para cima); Shift deixa a batida forte.
- As batidas entram no loop station.

## [3.0.0-alpha.3] - 2026-12-02
### Adicionado
- Loop station: grava 4 compassos depois de 1 compasso de contagem e repete em loop.
- Camadas (overdub): cada nova gravação soma por cima, alinhada ao loop. Desfazer camada (Backspace) e Limpar.
- Metrônomo liga/desliga e BPM ajustável (50 a 200, padrão 90).
- Grava acordes e melodia, vindos do mouse, teclado ou câmera. O loop toca em vozes separadas, sem cortar o que se toca ao vivo.
- Atalho R para gravar.
### Alterado
- Workflow de deploy dividido em build e deploy: um re-run não duplica mais o pacote do site.

## [3.0.0-alpha.2] - 2026-12-02
### Corrigido
- Zona do acorde, nota da melodia e controles agora seguem o ponto da pinça (entre polegar e indicador), não o centro da palma. Um círculo marca esse ponto no vídeo.

## [3.0.0-alpha.1] - 2026-12-02
Primeira parte da v3: controle com as duas mãos.
### Adicionado
- Rastreamento de até 2 mãos. A esquerda e a direita são definidas pela posição na tela.
- Mão esquerda: acordes em 7 zonas na metade esquerda, pinça toca, altura controla o filtro.
- Mão direita: altura escolhe a nota da melodia (uma oitava da escala), pinça toca, lados controlam o reverb.
- Voz solista com glide entre notas, uma oitava acima dos acordes.
- Nome da nota da melodia exibido sobre o vídeo.
### Alterado
- Tolerância de 250 ms quando a mão some por um instante, para o som não cortar.

## [2.0.0] - 2026-12-02
Controle por gestos da mão pela webcam.
### Adicionado
- Botão "Ativar câmera" (ou tecla C) com rastreamento da mão via MediaPipe Hand Landmarker, 100% no navegador.
- Esqueleto da mão desenhado sobre o vídeo espelhado.
- Posição horizontal da mão escolhe o acorde (7 zonas), com 150 ms de estabilidade antes de trocar.
- Pinça (polegar + indicador) dispara e solta o acorde, com histerese para não piscar.
- Altura da mão controla o filtro.
- Suavização das coordenadas com filtro One Euro.
### Alterado
- Onda sonora com ganho automático, visível mesmo em volumes baixos.

## [1.0.0] - 2026-12-02
Primeira versão completa: instrumento por mouse, toque e teclado.
### Adicionado
- Visualização da onda sonora em tempo real (canvas), mais lenta com movimento reduzido.
- Tom, escala, oitava e timbre ficam salvos no navegador.

## [0.2.1] - 2026-12-02
### Corrigido
- CSS agora é empacotado pelo Vite com hash no nome, evitando que o navegador use uma versão antiga em cache.

## [0.2.0] - 2026-12-02
### Adicionado
- Escolha de tom (12 notas) e escala (maior e menor).
- Troca de oitava (2 a 6) pelos botões ou teclas Z e X.
- 3 timbres: Pad suave, Synth clássico e Teclado elétrico (teclas Q, W e E).
- Eixo X do cursor controla o reverb.
- Nome do acorde em cada pad (ex.: Lám) e layout em 2 linhas no celular.

## [0.1.0] - 2026-12-02
### Adicionado
- Setup inicial com Vite e Tone.js.
- Pad de acordes por graus (I a vii°) em Dó maior.
- Filtro controlado pela altura do cursor.
- Atalhos de teclado 1 a 7 e suporte a toque.
- Deploy automático no GitHub Pages.
