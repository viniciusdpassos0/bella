# Changelog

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
