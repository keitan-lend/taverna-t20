# Taverna T20

Módulo para Foundry V14 e Tormenta20 1.6.7. Sem dependência de outros módulos.

**Versão 0.10.0: efeito do item ao consumir.**

## Publicar (o repositório precisa ser público)

Crie o repositório vazio `taverna-t20` em github.com/keitan-lend e, nesta pasta:

    git init -b main
    git add .
    git commit -m "Base do Taverna T20"
    git remote add origin https://github.com/keitan-lend/taverna-t20.git
    git push -u origin main
    git tag v0.10.0
    git push origin v0.10.0

A tag dispara o workflow que cria a release. Depois, no Foundry: Add-on Modules > Install Module > Manifest URL:

    https://github.com/keitan-lend/taverna-t20/releases/latest/download/module.json

## Validar no Foundry (mundo de teste)

No console (F12), com o mestre, usando um personagem de teste:

    const t = game.modules.get("taverna-t20").api.adapter;
    const a = game.actors.getName("NOME DO PERSONAGEM");
    await t.applyDebit(a, 25, "teste1"); // tira 2 TP 5 TC; repetir não cobra de novo
    const item = (await game.packs.get("tormenta20.pocoes").getDocuments())[0];
    await t.deliverItem(a, item.toObject(), 1, "teste1-linha1");

## Funcionalidades
Abra pelo botão **Tavernas** na aba de Diários.

**Mestre**
- Criar, duplicar, excluir, abrir e fechar tavernas, com anfitrião, imagem, descrição e horário (informativo).
- Cardápio por categorias, com itens dos compêndios ou próprios, preço, ajuste percentual, estoque e entrega (no local ou na ficha).
- Hospedagem por tipo de descanso, com preço por noite e limite de quartos. O quarto fica ocupado até o mestre liberar.
- Ver presentes, retirar personagens, cancelar pedidos, servir e marcar o que se perdeu.
- Fechar a conta em partes iguais ou por consumo individual, com retomada ou estorno se algo falhar.
- Editar o caixa, ver o consumo por personagem no livro-caixa e apagar registros.

**Jogador**
- Entrar e sair, pedir itens e hospedagem.
- Consumir o que foi servido: o item é usado pelo Tormenta20 como se saísse da ficha (diálogo e cartão no chat, onde se aplicam cura e efeitos). Produtos próprios não têm efeito.
- Ver a comanda e o que pagou.

## Testes

    npm test
