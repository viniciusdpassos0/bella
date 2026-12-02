# Bella

Sintetizador web acessível: toque acordes com mouse, teclado ou gestos da mão. 100% no navegador.

**Demo:** https://viniciusdpassos0.github.io/bella/

## Como usar

- Clique em **Iniciar áudio**.
- Clique, toque ou use as teclas **1 a 7** para tocar os acordes.
- Mova o cursor na vertical para abrir e fechar o filtro e na horizontal para mudar o reverb.
- Escolha tom, escala, oitava (Z / X) e timbre (Q, W, E). As escolhas ficam salvas no navegador.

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
│   └── theory.js    # escalas e acordes em notas MIDI
├── visual/
│   └── scope.js     # onda sonora no canvas
├── input/
│   ├── pointer.js   # mouse e toque
│   ├── keyboard.js  # teclas 1 a 7
│   └── camera.js    # v2
└── utils/
    └── oneEuro.js   # v2
```

## Roadmap

- **v1.0** — mouse, toque e teclado
- **v2.0** — gestos pela webcam (MediaPipe)
- **v3.0** — duas mãos, loop station e Web MIDI

## Licença

MIT
