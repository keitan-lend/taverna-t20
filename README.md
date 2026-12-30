# Taverna T20

Módulo para Foundry V14 e Tormenta20 1.6.7. Sem dependência de outros módulos.

**Versão 0.5.0: preços base de estadia, conta igual ou individual, retirada de personagens, horário e categorias.**

## Atualizar (repositório já publicado)
Copie os arquivos novos sobre a pasta do projeto e rode:

    git add .
    git commit -m "Ajustes 0.5.0"
    git push
    git tag v0.5.0
    git push origin v0.5.0

No Foundry, use Atualizar na lista de módulos. A tela abre pelo botão Tavernas na aba de Diários.

## Publicar (o repositório precisa ser público)

Crie o repositório vazio `taverna-t20` em github.com/keitan-lend e, nesta pasta:

    git init -b main
    git add .
    git commit -m "Base do Taverna T20"
    git remote add origin https://github.com/keitan-lend/taverna-t20.git
    git push -u origin main
    git tag v0.1.0
    git push origin v0.1.0

A tag dispara o workflow que cria a release. Depois, no Foundry: Add-on Modules > Install Module > Manifest URL:

    https://github.com/keitan-lend/taverna-t20/releases/latest/download/module.json

## Validar no Foundry (mundo de teste)

No console (F12), com o mestre, usando um personagem de teste:

    const t = game.modules.get("taverna-t20").api.adapter;
    const a = game.actors.getName("NOME DO PERSONAGEM");
    await t.applyDebit(a, 25, "teste1"); // tira 2 TP 5 TC; repetir não cobra de novo
    const item = (await game.packs.get("tormenta20.pocoes").getDocuments())[0];
    await t.deliverItem(a, item.toObject(), 1, "teste1-linha1");

## Testes

    npm test
