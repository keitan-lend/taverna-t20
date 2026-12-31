# Taverna T20

Módulo para Foundry V14 e Tormenta20 1.6.7. Sem dependência de outros módulos.

**Versão 1.0.2.** Testado no Foundry V14 (build 370).

## Instalação
No Foundry: **Add-on Modules > Install Module**, cole em **Manifest URL** e instale:

    https://github.com/keitan-lend/taverna-t20/releases/latest/download/module.json

## Funcionalidades
Abra pelo botão **Tavernas** na aba de Diários.

**Mestre**
- Criar, duplicar, excluir, abrir e fechar tavernas, com anfitrião, imagem, descrição e horário (informativo).
- Cardápio por categorias, com itens dos compêndios ou próprios, preço, ajuste percentual, estoque e entrega (no local ou na ficha).
- Hospedagem por tipo de descanso, com preço por noite e limite de quartos. O quarto fica ocupado até o mestre liberar.
- Ver presentes, retirar personagens, cancelar pedidos, servir e marcar o que se perdeu.
- Fechar a conta em partes iguais ou por consumo individual, com retomada ou estorno se algo falhar.
- Adicionar produtos dos compêndios um a um ou comidas e bebidas de uma vez por módulo (alquímicos só um a um); recolher ou remover categorias inteiras.
- Editar ou zerar os dias passados.
- Controlar os dias: **Encerrar o dia** passa a noite de quem tem estadia, limpa a mesa e libera quartos encerrados; quem está sem estadia paga a própria conta e sai (sem saldo, sai e a conta fica aberta).
- Editar o caixa, ver o consumo por personagem no livro-caixa e apagar registros.

**Jogador**
- Entrar e sair, pedir itens e hospedagem.
- Consumir o que foi servido: o item é usado pelo Tormenta20 como se saísse da ficha (diálogo e cartão no chat, onde se aplicam cura e efeitos). Produtos próprios não têm efeito.
- Recolher o cardápio por categoria, ver a comanda e o que pagou.
- **Passar a noite** com a estadia. O dia vira quando todos os presentes passarem a noite ou saírem; o que estava servido e não foi consumido se perde.

A conta pode ser paga a qualquer momento, inclusive só no último dia.

## Testes

    npm test
