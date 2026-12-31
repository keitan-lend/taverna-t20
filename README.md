# 🍺 Taverna T20

### Sua próxima aventura começa na mesa de uma taverna!

Toda boa jornada começa em algum lugar: uma estalagem à beira da estrada, uma cervejaria movimentada ou aquele estabelecimento duvidoso onde o grupo sempre acaba encontrando mais problemas do que gostaria.

Com o **Taverna T20**, você pode trazer esse pedaço de Arton para dentro do Foundry VTT! Crie tavernas, monte cardápios, sirva refeições, ofereça hospedagem e deixe os aventureiros aproveitarem um merecido descanso — enquanto a conta continua crescendo. 🍻

O módulo foi desenvolvido para **Tormenta20**, com gerenciamento pelo Mestre e uma interface própria para os jogadores.

**Versão 1.4.1** · Foundry VTT 14 · Tormenta20 1.6.7

---

## 🏰 O que você pode fazer?

### 🗝️ Escolha o tipo de estabelecimento

| Tipo | O que oferece | Hospedagem |
|---|---|---|
| 🍺 Taverna | Comidas e bebidas | Sim |
| ⚔️ Armeiro | Armas, armaduras, escudos, vestuário e equipamentos | Não |
| ⛪ Templo | Itens sagrados, esotéricos, vestuário, alimentos divinos e itens litúrgicos | Sim |
| 🔮 Místico | Poções, alquímicos, pergaminhos, esotéricos e acessórios | Não |

Fora da taverna, os itens dos compêndios vão para a ficha depois do pagamento. O Mestre pode mudar a entrega item a item e adicionar itens de outros tipos.

Os itens dos deuses aparecem no Templo quando um suplemento que os traz está instalado; o módulo não inclui o conteúdo.

### 🍖 Monte sua própria taverna

Crie quantas tavernas quiser e dê a cada uma sua própria identidade!

- Defina nome, anfitrião, imagem e descrição.
- Configure o horário de funcionamento e controle quando a taverna está aberta ou fechada.
- Ajuste os preços do estabelecimento com um percentual global.
- Duplique tavernas para reaproveitar configurações.
- Gerencie diferentes estabelecimentos e suas respectivas contas.

### 📜 Prepare o cardápio

Nenhuma taverna sobrevive apenas de histórias de aventureiros. É preciso ter comida e bebida!

- Organize o cardápio por categorias.
- Adicione itens dos compêndios do Tormenta20 ou crie produtos próprios.
- Importe produtos individualmente ou adicione comidas e bebidas de um compêndio em lote.
- Defina preços, imagens e estoque.
- Escolha se o produto será consumido no local ou entregue diretamente na ficha do personagem.
- Recolha ou remova categorias inteiras quando quiser renovar o cardápio.

Os itens importados do sistema podem ser utilizados diretamente pela ficha do personagem, preservando os diálogos e efeitos previstos pelo Tormenta20.

Já os produtos personalizados servem para representar qualquer coisa que sua imaginação colocar no cardápio, mas não possuem efeitos automáticos na ficha.

### 🛏️ Ofereça uma boa noite de descanso

Depois de enfrentar monstros, armadilhas e os planos questionáveis do próprio grupo, os aventureiros merecem uma cama confortável.

Configure hospedagens com os quatro tipos de descanso do Tormenta20:

- **Ruim**
- **Comum**
- **Confortável**
- **Luxuoso**

Cada modalidade pode ter seu próprio preço por noite e limite de quartos disponíveis.

O Mestre acompanha as hospedagens e pode liberar quartos manualmente. Quando a estadia termina e o dia avança, os quartos correspondentes são liberados automaticamente.

### 🍻 Atenda seus clientes

Os jogadores também têm sua própria interface para aproveitar os serviços da taverna.

- Entre e saia do estabelecimento.
- Consulte o cardápio por categorias.
- Faça pedidos de comida e bebida.
- Solicite hospedagem.
- Acompanhe a própria comanda e os pagamentos realizados.
- Consuma os itens servidos e receba os efeitos do sistema quando aplicáveis.
- Passe a noite para concluir o descanso.

A interface permite que cada jogador cuide de seus próprios pedidos, enquanto o Mestre acompanha o movimento da casa.

### 🌙 A noite avança em Arton

Uma taverna não é apenas um lugar para comprar comida: ela também pode fazer parte da passagem do tempo da aventura.

Quando um personagem hospedado escolhe **Passar a noite**, o módulo registra a noite utilizada e aplica à ficha o descanso correspondente à hospedagem.

Quando todos os hóspedes presentes tiverem passado a noite ou deixado o estabelecimento, o dia da taverna avança automaticamente.

Nesse processo:

- Itens servidos que não foram consumidos são considerados perdidos.
- Estadias concluídas liberam seus quartos.
- O controle de noites é atualizado para o novo dia.

O Mestre também pode encerrar o dia manualmente quando precisar avançar a rotina da taverna.

Se quiser, ative por taverna o avanço de 1 dia no calendário a cada virada.

### 💰 A conta chega para todos!

O módulo mantém uma comanda para cada personagem e permite fechar a conta de duas maneiras:

- **Por consumo individual:** cada personagem paga pelo que consumiu.
- **Dividida igualmente:** o valor é repartido entre os personagens selecionados para pagar.

A conta pode ser paga a qualquer momento, inclusive apenas no último dia da estadia.

O Mestre também pode acompanhar o caixa e consultar o livro-caixa, com registros de movimentações e consumo por personagem.

Se um pagamento for interrompido por algum problema, é possível retomar o processamento ou cancelar a operação e estornar os valores já debitados.

### 📒 Fiado

Quem sai sem pagar entra na lista de fiado da taverna. O Mestre pode **cobrar** o valor quando quiser ou **perdoar** a dívida, que fica registrada no livro-caixa. O que iria para a ficha não é entregue quando a dívida é perdoada.

---

## 🧙 Como funciona na prática?

1. **O Mestre prepara a taverna:** configura o estabelecimento, o cardápio e as hospedagens.
2. **As portas se abrem:** os jogadores entram e começam a fazer seus pedidos.
3. **A casa fica movimentada:** o Mestre serve os pedidos e acompanha o consumo.
4. **Chega a hora de descansar:** os personagens hospedados passam a noite e recebem o descanso na ficha.
5. **Um novo dia começa:** o movimento é atualizado, quartos concluídos são liberados e a aventura continua — com a conta esperando para ser paga!

---

## ⚙️ Instalação

### Pelo Manifest URL (recomendado)

1. Abra o Foundry VTT.
2. Acesse **Add-on Modules**.
3. Clique em **Install Module**.
4. Cole o endereço abaixo no campo **Manifest URL**:

   `https://github.com/keitan-lend/taverna-t20/releases/latest/download/module.json`

5. Clique em **Install**.
6. Ative o módulo nas configurações da sua campanha.

### Instalação manual

Se preferir instalar manualmente:

1. Acesse a página de [Releases do Taverna T20](https://github.com/keitan-lend/taverna-t20/releases).
2. Baixe o arquivo `module.zip` da versão desejada.
3. Extraia o conteúdo para a pasta `Data/modules/taverna-t20` da instalação do Foundry VTT.
4. Reinicie o Foundry VTT, caso ele já estivesse aberto.
5. Ative o módulo nas configurações da sua campanha.

**Atenção:** confira se o arquivo `module.json` está diretamente dentro da pasta `taverna-t20`, e não em uma subpasta criada durante a extração.

---

## 📌 Requisitos e observações

- **Foundry VTT:** versão 14.
- **Sistema:** Tormenta20, versão 1.6.7.
- Não exige outros módulos para funcionar.
- É necessário que exista um Mestre ativo conectado para as operações da taverna.
- Os jogadores precisam ter permissão de proprietário (*Owner*) sobre o personagem que desejam utilizar.
- A automação de abertura e fechamento utiliza o relógio do mundo do Foundry VTT. O Calendário de Arton pode ser utilizado em conjunto, mas não é obrigatório.
- O campo de horário descritivo da taverna é apenas informativo. Para automatizar a abertura e o fechamento, é necessário habilitar a opção correspondente e configurar os horários.
- A entrega de itens diretamente na ficha está disponível para produtos importados do sistema. Produtos personalizados não aplicam efeitos automaticamente.
- O pagamento da hospedagem não libera o quarto imediatamente: a ocupação é mantida até o término da estadia ou a liberação pelo Mestre.
- Se o descanso automático não puder ser aplicado à ficha, o Mestre será avisado para usar o Descanso do sistema.

---

## 🛠️ Desenvolvimento e testes

Para executar os testes automatizados do projeto:

```bash
npm test
```

---

## 📄 Licença

Código sob a [licença MIT](LICENSE). Projeto de fã, sem vínculo oficial com os detentores de Tormenta20.

---

## 🗺️ Projeto

**Taverna T20** é um projeto independente para ampliar as possibilidades de jogo de Tormenta20 no Foundry VTT.

- [Repositório no GitHub](https://github.com/keitan-lend/taverna-t20)
- [Baixar a versão mais recente](https://github.com/keitan-lend/taverna-t20/releases/latest)
- [Manifest URL](https://github.com/keitan-lend/taverna-t20/releases/latest/download/module.json)

Encontrou algum problema, tem uma ideia para melhorar o módulo ou gostaria de sugerir uma funcionalidade?

Abra uma [issue no GitHub](https://github.com/keitan-lend/taverna-t20/issues) e compartilhe sua sugestão!

**Boas aventuras — e não esqueçam de pagar a conta antes de partir!** 🍺