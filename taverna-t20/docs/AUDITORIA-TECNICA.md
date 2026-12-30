# Auditoria técnica (30/12/2026)

## Confirmado no código
**Tormenta20 1.6.7**
- Moedas: `actor.system.dinheiro.{tc,tp,to,tl}` (`module/dataModel/helpers.mjs`, `schemaCurrency`).
- Item: `system.qtd` e `system.preco` (`module/dataModel/item/item.mjs`).
- Consumível: tipo `consumivel`; `system.tipo` inclui `potion`, `alchemy`, `food`, `scroll`, `ammo`, `material` (`item/physical/consumable.mjs`).
- Descanso: Ruim 0.5, Normal 1, Confortável 2, Luxuoso 3; `actor.descanso(...)` (`module/apps/rest-config.mjs`, `documents/actor.mjs`).

**T20 Hayd Loja 2.2.0**
- `preco` é tratado como prata (TP); conversão TL 1000, TO 100, TP 10, TC 1 (`shop-app.js`, `toCobre`).
- Platina visível: flag `tormenta20.sheet.mostrarPlatina`.
- Entrega: `entregarItem` empilha em `system.qtd`.
- API pública só abre janelas e identifica mercador (`main.js`).

**Hearth & Host 0.4.0 (commit 2167c9a)**
- Um JournalEntry por taverna, em flag (`tavern/tavern-store.mjs`).
- Pedidos validados pelo GM ativo via socket (`service/net.mjs`).
- Já tem quartos com reserva por noites (`logic/rooms.mjs`).
- No fechamento o mestre informa o valor pago; anota caixa e livro (`service/order-service.mjs`, `settle`). Pelo comentário do arquivo, pedir não move dinheiro.
- Suporta dnd5e e Daggerheart, não Tormenta20.

## Hipóteses a testar no Foundry
- `applyDebit` e `deliverItem` na ficha real.
- Nome do compêndio `tormenta20.pocoes` carregando itens.
- ApplicationV2 no V14 instalado.

## Modelo da taverna (JournalEntry, flag `taverna-t20.tavern`)
    { schemaVersion, name, description, img, host, open, cash,
      menu:    [{ id, itemUuid, itemSnapshot, name, priceCopper, stock|null, deliveryMode }],
      lodging: [{ rest: "ruim|normal|confortavel|luxuoso", priceCopper, enabled }],
      guests: [], tab: [], ledger: [] }

## Hospedagem (novo em relação ao guia)
O mestre ativa os tipos de descanso oferecidos e o preço por noite. O jogador pede a estadia e ela entra na mesma comanda. No pagamento é debitada como as outras linhas, sem entregar item. O descanso continua sendo feito pela ficha.
Adotado: preço por personagem por noite, sem controle de número de quartos.

## Próximas etapas
2. Diretório e editor do mestre, cardápio e hospedagem.
3. Tela do jogador, comanda e socket.
4. Pagamento (estados, um ou vários pagadores), caixa, livro e recuperação.
5. Testes integrados e acabamento.
