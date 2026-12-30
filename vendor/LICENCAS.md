# Bibliotecas embutidas (sem dependência de internet)

Versões fixas vendorizadas em `frontend/vendor/`, servidas pelo
próprio site. Nenhuma tela busca biblioteca em CDN: PDF
(receituário e demais), gráfico, estilos e ícones funcionam com a
internet fora, desde que a página já tenha carregado uma vez (o
service worker guarda estes arquivos em cache).

| Arquivo | Biblioteca | Versão | Licença |
|---|---|---|---|
| `tailwind.js` | Tailwind CSS (Play CDN build) | 3.4.17 | MIT |
| `chart.umd.min.js` | Chart.js | 4.4.1 | MIT |
| `qrcode-generator.js` | qrcode-generator (Kazuhiko Arase) | 1.4.4 | MIT |
| `jspdf.umd.min.js` | jsPDF | 2.5.1 | MIT |
| `jspdf.plugin.autotable.min.js` | jsPDF-AutoTable | 3.5.25 | MIT |
| `font-awesome.min.css` + `webfonts/fa-*.woff2` | Font Awesome Free | 6.4.0 | CSS: MIT; fontes: SIL OFL 1.1; ícones: CC BY 4.0 |
| `webfonts/inter-latin-wght-normal.woff2` | Inter (variável, latim) | via @fontsource-variable/inter | SIL OFL 1.1 |
| `webfonts/marcellus-latin-400-normal.woff2` | Marcellus (latim) | via @fontsource/marcellus | SIL OFL 1.1 |

Os avisos de copyright de cada biblioteca estão no cabeçalho dos
arquivos minificados. No PEDI, Inter e Marcellus vão embutidas; nas demais telas a fonte usa a pilha do sistema
(sem Google Fonts), para não depender de rede.

- Marcellus (marca "Ártemis" no PEDI) — SIL Open Font License 1.1, via @fontsource/marcellus.
- Inter (interface do PEDI) — SIL Open Font License 1.1, via @fontsource-variable/inter.
