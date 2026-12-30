# Mina do Tatu

Jogo idle de mina com física, em português, para jogar no celular. O funil solta pedras, você abre a comporta, os pilões quebram e os tatus levam os pedaços ao coletor.

São 25 fases em 5 mundos. Para passar de fase, leve todas as peças ao nível máximo.

## Jogar em tela cheia no iPhone

1. Abra a página do jogo no Safari.
2. Toque em Compartilhar e em Adicionar à Tela de Início.
3. Abra pelo ícone.

O progresso fica salvo no aparelho. Para levar a outro lugar, abra a engrenagem, toque em Progresso e copie o código.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `sim.js` | Física, economia e regras |
| `extras.js` | Acontecimentos, museu, desafios e classes dos tatus |
| `draw.js` | Todo o desenho, em canvas |
| `sound.js` | Sons e música, sintetizados |
| `ui.js` | Botões, avisos, salvamento e laço principal |

Não há etapa de build. Para testar no computador: `python3 -m http.server` e abra `http://localhost:8000`.
