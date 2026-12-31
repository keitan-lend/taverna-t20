# Referência técnica
- Sistema: Tormenta20 1.6.7. Moedas em `system.dinheiro.{tc,tp,to,tl}`; `system.preco` em T$ (1 T$ = 10 TC); quantidade em `system.qtd`; origem em `system.source`.
- Uso de consumível: `Item#roll` num item temporário (`integration/tormenta20/use.js`). O cartão guarda os dados em flags; cura e efeitos são aplicados pelos botões do cartão.
- Dados: um JournalEntry por taverna, flag `taverna-t20.tavern`. Valores em TC inteiros.
- Jogadores pedem por socket; o mestre ativo valida e grava. A tela do jogador só mostra o público, mas os dados do mundo chegam a todos os clientes.
- Pagamento em etapas repetíveis (`services/payment-service.js`), com marcador na ficha contra cobrança dupla.
- Referências sem dependência: Hearth & Host (modelo de taverna) e T20 Hayd Loja (moedas e entrega).

## Fora da 1.0
- Calendário de Arton (opcional): passar o dia e abrir/fechar automaticamente.
- Aplicar o descanso na ficha ao passar a noite.
- Outros tipos de estabelecimento.
- Tradução: textos das telas ainda fixos em português.
