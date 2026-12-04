# Bella

Sintetizador web acessível: toque acordes com mouse, teclado ou gestos da mão. 100% no navegador.

**Demo:** https://viniciusdpassos0.github.io/bella/

## Como usar

- Clique em **Iniciar áudio**.
- Clique, toque ou use as teclas **1 a 7** para tocar os acordes.
- Mova o cursor na vertical para abrir e fechar o filtro e na horizontal para mudar o reverb.
- Escolha tom, escala, oitava (Z / X) e timbre (Q, W, E). As escolhas ficam salvas no navegador.

### Modo violão

- Escolha **Violão** no seletor de instrumento.
- Com câmera: mão esquerda estendida como no braço do violão (cada faixa roxa é um acorde, da esquerda para a direita, como os pads); o indicador da mão direita cruzando a linha dourada faz a batida, para baixo ou para cima. Quanto mais rápido, mais forte.
- Sem câmera: escolha o acorde nos pads ou teclas 1–7 e toque com **Espaço** (para baixo) e **B** (para cima).

### Loop station (v3)

- Ajuste o BPM e aperte **Gravar loop** (ou **R**). Depois de 1 compasso de contagem, grava 4 compassos.
- O loop repete sozinho. Grave de novo para somar camadas; **Backspace** desfaz a última.
- Funciona com mouse, teclado e câmera.

### Modo câmera (v2)

- Clique em **Ativar câmera** (ou tecla **C**) e permita o acesso.
- Mova a mão para os lados para escolher o acorde.
- Junte polegar e indicador (pinça) para tocar; abra para soltar.
- Suba e desça a mão para abrir e fechar o filtro.
- **Duas mãos:** a esquerda escolhe e toca o acorde; a direita toca a melodia (altura = nota, lados = reverb).
- O vídeo é processado só no seu navegador; nenhuma imagem sai do computador.

## Rodar localmente

```bash
npm install
npm run dev
```

## Estrutura

```
src/
├── main.js          # inicialização
├── mapper.js        # intenções de entrada -> comandos de áudio
├── audio/
│   ├── engine.js    # síntese (Tone.js) e efeitos
│   ├── presets.js   # timbres
│   ├── looper.js    # loop station e metrônomo
│   ├── guitar.js    # violão de 6 cordas
│   └── theory.js    # escalas e acordes em notas MIDI
├── visual/
│   └── scope.js     # onda sonora no canvas
├── input/
│   ├── pointer.js   # mouse e toque
│   ├── keyboard.js  # teclas 1 a 7
│   └── camera.js    # mão via MediaPipe
└── utils/
    └── oneEuro.js   # suavização dos pontos
```

## Roadmap

- **v1.0** — mouse, toque e teclado
- **v2.0** — gestos pela webcam (MediaPipe)
- **v3.0** — duas mãos, loop station e Web MIDI

## Licença

MIT
