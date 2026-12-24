# PrivadIn mobile: design

Estado: **aprovado e implementado**. Prontos: tokens, componentes de base, barra de cinco abas, Trono, Recibo, Ranking, Ligas, Moedas, o envio de poopcoins, Cuiter, Histórico, Perfil, o perfil de colega, Entrar, Notificações, a tela de falha, a Retrospectiva, as imagens de compartilhar e a Administração. Nenhuma tela ficou com o visual antigo; falta conferir em aparelho. Este arquivo vale para `/mobile`; a versão web antiga em `/src` saiu de uso e está fora do escopo.

Mockups: https://claude.ai/artifact/6ddrFKhnnSTJJpFb4J7b9c (privado). Os dados que aparecem neles são exemplos.

Índice: [1. Análise](#1-análise) · [2. Conceito](#2-conceito) · [3. Fundamentos](#3-fundamentos) · [4. Componentes](#4-componentes) · [5. Navegação](#5-navegação) · [6. Telas](#6-telas) · [7. Estados](#7-estados) · [8. Movimento](#8-movimento) · [9. Responsividade e acessibilidade](#9-responsividade-e-acessibilidade) · [10. Implementação](#10-implementação) · [11. Decisões em aberto](#11-decisões-em-aberto)

---

## 1. Análise

Feita por leitura do código, pelas capturas da Play Store e com o app rodando no navegador (390 por 844, banco padrão, conta de jogador sem registros). **Conferidas ao vivo**: Entrar, Cadastro, Trono, Ranking, perfil de colega, Cuiter, conversa, Extrato, Loja, Métricas, Stats, Perfil (Jornada, Finanças, Segurança), Ligas vazia, menu e notificações. **Só pelo código**: Administração, ligas com membros, retrospectiva, recompensa do registro e edição de sessões.

### 1.1 Arquitetura

- Expo SDK 58, React Native 0.88, React 19, TypeScript, Firebase (listeners do Firestore).
- Sem biblioteca de navegação: `App.tsx` guarda `currentTab: TabType` e renderiza a tela dentro de `Shell`.
- Cada tela tem estilos próprios em `StyleSheet`. Não há camada de tokens nem componentes de base compartilhados.
- `ThemeContext` e `utils/i18n.ts` existem, mas quase não têm consumidores (ver 1.4).
- A versão web antiga em `/src` usa o mesmo banco, mas não é mais usada.

### 1.2 Telas e fluxos

| Rota | Tela | Função principal |
|---|---|---|
| (sem sessão) | Login | Entrar, criar conta, código de liga, termos, idioma |
| `timer` | Dashboard | Registrar, ver cooldown, sequência, rodada da semana |
| `ranking` | Ranking | Pódio, lista semanal e geral, busca, compartilhar |
| `groups` | Groups | Ligas: criar, entrar, administrar |
| `cuiter` | Cuiter | Feed pago em poopcoins, reações, respostas |
| `poopcoins` | Poopcoins | Extrato, loja, emissão, transferência |
| `analytics` | Analytics | Métricas, conquistas, histórico editável |
| `profile` | Profile | Identidade, itens, jornada, salário, segurança |
| `admin` | Admin | Nove áreas administrativas |
| modal | YearInReview | Retrospectiva em slides |

Fluxo central: abrir, registrar, ver recompensa, comparar no ranking. É o caminho que o redesign encurta primeiro.

### 1.3 Problemas de hierarquia e usabilidade

1. **O botão principal chega tarde.** Confirmado ao vivo: em 844 de altura, "Registrar cagada" aparece cortado pela barra inferior, com só a borda visível. Antes dele há edição, comunicado, saudação, três cards, pontos, ganho e uma explicação.
2. **Informação repetida.** Na mesma tela, a edição aparece cerca de quatro vezes e o saldo de poopcoins, três.
3. **O Ranking gasta a tela com cabeçalho.** Título, ligas, abas, prazo, três métricas e busca ficam fixos e ocupam 47% da altura. A lista rola em uma fresta. Apelidos longos aparecem cortados no pódio.
4. **Navegação duplicada.** Seis abas apertadas em 360 dp, mais um menu lateral que repete todas elas. Ligas só aparecem pelo menu ou por um banner.
5. **Perfil em cinco abas horizontais**, com o inventário em duas delas.
6. **Tudo grita.** Pesos de 700 a 900 em quase todo texto, caixa alta e emoji em rótulos: nada se destaca.
7. **Feedback por diálogo do sistema.** São 166 linhas com `Alert.alert`, inclusive para sucesso simples.

### 1.4 Medições

| Medida | Valor |
|---|---|
| Cores hex escritas nas telas e componentes | 2.006 (64 distintas) |
| Cores `rgba()` distintas | 122 |
| Ocorrências de `#eab308` | 292 |
| Declarações de `fontSize` | 965, em 35 tamanhos |
| Textos abaixo de 12 px | 318 (33%), chegando a 7 px |
| Raios de borda distintos | cerca de 30 |
| Emojis na interface | 539 |
| Áreas de toque | 324, com propriedades de acessibilidade em só 2 arquivos |

Recursos que existem na interface mas não funcionam como prometido:

- **Tema claro**: nenhuma tela aplica as cores do contexto. Escolher "Claro" não muda nada.
- **Idioma**: só a tela de login traduz. Dentro do app, tudo segue em português.
- **Custo no Cuiter**: cada post mostra "1 PC" fixo. Hoje coincide com o custo configurado; se ele mudar, os posts mostram o valor errado.
- **Pódio diferente em duas telas**: com empate, o Trono e o Ranking mostram pessoas diferentes em 2º e 3º. O Trono busca só 5 pessoas e desempata depois; o Ranking busca 60.
- **Sequência semanal ambígua**: o pódio escreve "11s" para 11 semanas, que se lê como segundos. Na lista, o mesmo dado aparece como "sem".
- **Horário comercial fixo**: Stats e conquistas usam 8h às 18h, mesmo que a jornada da pessoa seja outra.
- **Etiqueta da edição**: com "Ed. XLVIII", ela encosta no saldo no topo e fica por baixo dele.
- **Versão**: o login mostra 1.0.53, `package.json` diz 1.0.8 e `app.json`, 1.0.2.
- **Etiqueta de ambiente** ("PRODUÇÃO / Banco") aparece para todos os usuários no Perfil.
- **Som**: cada componente guarda sua própria cópia da preferência; mudar em um lugar não atualiza o outro na hora.

### 1.5 Limitações técnicas

- Não estão instalados `reanimated`, `gesture-handler`, `expo-haptics` nem `expo-system-ui`. A proposta não precisa deles.
- Fontes podem ser carregadas por `expo-font`, que já vem com o `expo`, e chegam por atualização OTA.
- `runtimeVersion` segue `appVersion`: uma OTA só alcança aparelhos com a mesma versão do app.
- Ícone, splash, `userInterfaceStyle` e `expo-system-ui` exigem novo build nas lojas.
- O tema "Sistema" no Android depende desse build: o app hoje está fixado em `dark`.
- Os cards de compartilhamento são capturados fora da tela, com 540 px de largura e altura calculada (`getShareCardHeight`). O contrato precisa ser mantido.

### 1.6 O que não pode se perder

- **Entrada e cadastro**: nome, código da liga, código de convite com bônus, aceite dos termos, recuperar senha, idioma, frase de confidencialidade.
- **Trono**: registro, cooldown, confirmação no almoço e fora do expediente, comunicado, som, sequência, líderes da semana, registros recentes, compartilhar, atalho da retrospectiva, frase "Sabedoria corporativa".
- **Ranking**: semanal, geral (quando o admin habilita), busca, pódio, título equipado, sequência em dias e em semanas, prazo da rodada, histórico de edições, compartilhar imagem.
- **Perfil de colega**: troféus com a disputa de cada edição, chave, gorjeta, estatísticas, conquistas, sessões e posts.
- **Ligas**: criar, entrar por código, colar, copiar, compartilhar, editar, remover membro, excluir, sair.
- **Cuiter**: publicar, custo, aviso de saldo insuficiente, limite de 80 caracteres, reações, respostas pagas, excluir, abrir autor.
- **Moedas**: saldo e saldo só de gasto, copiar ID, enviar, extrato pessoal e geral, hash, loja com categorias, raridade, estoque, limite por pessoa, preço dinâmico, equipar, emissão (teto, emitidas, queimadas, disponíveis) e a explicação da blockchain.
- **Histórico**: estimativa anual, médias, últimos 7 dias, parcela no expediente, 24 horas do dia, dias da semana, 10 conquistas com progresso, corrigir, excluir, abrir no mapa, paginação.
- **Perfil**: foto e recorte, apelido, frase, cor, itens, modelos de jornada, fuso, duração padrão, salário por mês ou hora com simulador, notificações, senha, exportar dados, excluir conta, página de exclusão e canal de dados pessoais, atualizações, convite, retrospectiva, troféus.
- **Admin**: usuários, loja, registros, economia, competição, ligas, tentativas, reset semanal, auditoria.
- **Notificações** com destino por tipo, termos de uso, trocas de senha, tela de erro.

---

## 2. Conceito

### O banheiro da firma

O PrivadIn é uma piada contada com cara séria: a empresa administra a ida ao banheiro com a solenidade de um departamento. A interface assume esse papel. É o banheiro de uma firma brasileira dos anos 70, com louça colorida, trinco na porta, riscos de contagem, comunicado na parede, crachá e recibo.

**Personalidade**: solene, bem conservada, levemente absurda. Quem faz a graça é o texto e a situação, não o emoji.

**O que ela não é**: painel financeiro escuro com dourado, jogo de cassino, template de cards.

### Uma assinatura e uma marca

**O trinco.** O disco "livre/ocupado" da porta do banheiro é o objeto central do app e responde à única pergunta que importa ao abrir: posso ir agora?

| Janela | Quando | Pino | Ação |
|---|---|---|---|
| Livre | No expediente, sem cooldown | Vertical | Registra |
| Almoço | No intervalo | Vertical | Pede confirmação |
| Folga | Fora do expediente | Vertical | Pede confirmação |
| Ocupado | Em cooldown | Horizontal | Bloqueada; o anel mostra quanto falta |

O estado é sempre dito por palavra, cor e posição do pino. As regras são as que já existem em `workSchedule.ts` e no cooldown.

**Os riscos.** No Trono, a parede colorida é a porta da cabine, e a sequência é contada nela em risquinhos, em grupos de cinco. Um risco é um dia seguido. É a marca que qualquer porta de banheiro tem, conta de relance e não compete com o trinco. No recibo, o risco do dia aparece em vermelho.

| Dias | Desenho |
|---|---|
| 0 | Porta limpa e "Registre hoje para o primeiro risco" |
| 1 a 15 | Uma fileira, tamanho cheio |
| 16 a 50 | Duas fileiras de 25, a 68% |
| Acima de 50 | A porta fica cheia e o número continua contando |

O número de dias está sempre escrito ao lado. A irregularidade de cada risco é fixa por posição, para não tremer entre uma abertura e outra.

### O que foi recusado

- **Dourado sobre quase preto**: é a identidade atual e a de qualquer app de cripto. O latão fica restrito a dinheiro e troféus.
- **Cards arredondados com sombra**: substituídos por parede, folha e linha de rejunte.
- **Azulejo modular como unidade de dado**: chegou a ser desenhado e saiu. O padrão pesava na tela e disputava atenção com o trinco. O quadriculado de fundo saiu junto; as paredes são lisas.
- **Marrom e cocô como tema visual**: óbvio e cansativo no uso diário. O pictograma existe, mas aparece pouco.

---

## 3. Fundamentos

### 3.1 Cor

**Base, luz acesa (tema claro)**

| Token | Hex | Uso |
|---|---|---|
| `louca` | `#F6F9F5` | Fundo de leitura |
| `bancada` | `#E6EEE8` | Apoio, avisos, controles inativos |
| `rejunte` | `#C3D2CA` | Linhas de 1,5 px |
| `tinta` | `#12302A` | Texto e botão principal |
| `tinta2` | `#47615A` | Texto secundário, borda de campo |
| `livre` | `#167A51` | Pode registrar, entrada de moedas |
| `ocupado` | `#B93227` | Cooldown, erro, exclusão |
| `almoco` | `#7A5200` | Janela do trinco no intervalo |
| `folga` | `#3D5787` | Janela do trinco fora do expediente |
| `latao` | `#E5A92B` | Só dinheiro e troféus, como preenchimento |
| `lataoTexto` | `#7A5200` | Dinheiro em texto sobre louça |

**Louças: uma cor por ambiente.** Todas têm a mesma luminosidade em OKLCH, então nenhuma tela pesa mais que outra e a cor funciona como endereço.

| Louça | Clara | Escura | Ambiente | Cor de perfil equivalente |
|---|---|---|---|---|
| Verde-água | `#A0D7C4` | `#1F473B` | Trono, Entrar | Esmeralda |
| Azul-piscina | `#9FD2E9` | `#1F4453` | Ranking, Ligas | Ciano |
| Rosa | `#EFB9BA` | `#563334` | Cuiter | Neon |
| Caramelo | `#E5C489` | `#4C3C1E` | Moedas, Loja | Ouro |
| Lilás | `#CFC0EC` | `#423855` | Histórico | Púrpura |
| Telha | `#F8B999` | `#543627` | Perfil | Brasa |
| Azul-corporativo | `#B3CAF2` | `#303E59` | Perfil | Corporativo |

O valor de `themeColor` salvo no banco **não muda**: só a exibição é convertida, sem migração de dados.

A Administração não tem louça. O cabeçalho é de tinta, para deixar claro que ali se mexe na conta dos outros. Ele usa `TINTA_FIXA` (`#12302A`, texto `#F6F9F5`) nos dois temas: a `tinta` do escuro é clara e viraria uma faixa branca no alto da tela.

**Base, luz apagada (tema escuro)**

| Token | Hex |
|---|---|
| `louca` | `#0E211D` |
| `bancada` | `#17312B` |
| `rejunte` | `#2E4D45` |
| `tinta` | `#EAF3ED` |
| `tinta2` | `#9FBAB0` |
| `latao` | `#F0BC55` |
| `livre` texto / preenchimento | `#55C492` / `#198055` |
| `ocupado` texto / preenchimento | `#F2857A` / `#C8443A` |

No escuro, o trinco continua de louça clara. É a única peça acesa do ambiente.

**Regras de contraste (calculadas)**

| Par | Razão |
|---|---|
| `tinta` sobre `louca` | 13,4 |
| `tinta2` sobre `louca` | 6,3 |
| `livre` sobre `louca` / `bancada` | 5,0 / 4,5 |
| `ocupado` sobre `louca` | 5,6 |
| `tinta` sobre as louças claras | 8,3 a 8,8 |
| `tinta2` sobre as louças claras | 3,9 a 4,2 |
| `tinta` / `tinta2` no escuro | 14,8 / 8,1 |
| Texto claro sobre `livre` / `ocupado` no escuro | 4,6 / 4,6 |

Consequência: **sobre parede colorida, texto é sempre `tinta`**. Nada de `tinta2`, `ocupado` ou `lataoTexto` ali.

### 3.2 Tipografia

- **Gabarito** (Naipe Foundry, Brasil), 600 e 800: títulos, números, nomes e botões. Geométrica e um pouco torta, com cara de letreiro de porta.
- **Barlow**, 500 e 700: texto corrido, listas e ajuda. Vem da sinalização, tem boa leitura em corpo pequeno e numerais tabulares.

| Estilo | Fonte | Tamanho / linha | Uso |
|---|---|---|---|
| `placar` | Gabarito 800 | 56 / 60 | Saldo, contagem do cooldown |
| `numero` | Gabarito 800 | 40 / 44 | Números de destaque |
| `titulo` | Gabarito 800 | 28 / 32 | Nome da tela |
| `secao` | Gabarito 800 | 20 / 26 | Seções |
| `nome` | Gabarito 600 | 18 / 24 | Nomes, botões, linhas de lista |
| `fala` | Barlow 500 | 20 / 26 | O que as pessoas escrevem no Cuiter |
| `texto` | Barlow 500 | 16 / 24 | Leitura |
| `apoio` | Barlow 500 | 14 / 20 | Secundário, menor texto de leitura |
| `aba` | Barlow 500 e 700 | 12,5 / 16 | Só o rótulo da barra inferior |

Regras: só a primeira letra maiúscula, sem rótulos em caixa alta; numerais tabulares em valores, posições e tempo; peso 800 no máximo uma vez por bloco. São 9 estilos no lugar de 35 tamanhos.

### 3.3 Espaço e grade

- Base 4: `4 8 12 16 20 24 32 48`.
- Margem lateral 20; 16 para grupos de controles.
- Texto alinhado à esquerda, valores à direita. Só o trinco fica centralizado.

### 3.4 Superfície, borda e raio

Toda tela tem duas partes: **parede** (cor do ambiente: estado ou resumo) e **folha** (louça: leitura e ação).

- Sem card por padrão. O que separa itens é uma linha de rejunte de 1,5 px.
- O raio vem do material: papel e porta 0 a 2; placa (botão, campo) 8; crachá 14; círculo só para trinco, avatar e moeda.
- Sem gradiente e sem sombra desfocada. O trinco tem uma aba sólida inferior, porque é a única peça que se aperta como objeto.

### 3.5 Ícones

- Sete pictogramas próprios, cheios: trono, ranking, rolo, moeda, riscos, coração e cocô.
- Utilitários (buscar, sino, compartilhar, olho) seguem com `lucide-react-native`, traço 2,25.
- **Emoji só quando é dado do usuário ou do catálogo**: avatar, badge e item da loja. Na interface, nenhum.
- A reação de riso vira a palavra "kkk".

### 3.6 Voz

Séria no tom, absurda no assunto. O vocabulário atual fica: "Registrar cagada", "Acessar o trono", "Glória ao trono", "Descanse o esfíncter antes do próximo trono remunerado". Saem emoji, caixa alta e exclamação. O botão diz o que faz e repete o verbo no resultado: "Publicar" leva a "Publicado".

---

## 4. Componentes

| Componente | Descrição | Substitui |
|---|---|---|
| `Trinco` | Janela com estado, pino e anel de tempo | Timer e avisos de horário |
| `Parede` | Fundo liso na cor do ambiente | Cabeçalhos em card |
| `Riscos` | Contagem de dias seguidos | Badge de sequência |
| `Barras` | Sessões por hora e nos últimos 7 dias; tocar em uma barra troca a leitura | Gráficos com estilos próprios |
| `Prontos` | Valores de um toque, abaixo do campo, ou escolha entre poucas opções (fuso, luz, idioma) | Botões locais |
| `Plaquinha` | Placa de latão parafusada para o que foi conquistado, com a edição gravada no crachá; sem conquista, só a marca e os furos | Emojis de conquista |
| `Folha` | Superfície de leitura | `Card` |
| `Cabecalho` | Título, ações e avatar; dentro de uma área, a seta de voltar entra no lugar do sino. `naTinta` deixa o texto claro, na Administração | Barra superior e menu lateral |
| `Barra` | Cinco abas | Barra atual de seis |
| `Botao` | Principal (tinta), contorno, texto, perigo | Estilos locais |
| `Seletor` e `Abas` | Segmentado de 2 ou 3 opções; no segundo nível, palavras sublinhadas, que quebram de linha quando não cabem | Abas locais |
| `Linha` | Item de lista com título, apoio e valor | Cards de lista |
| `Campo` | Rótulo acima, ajuda ou erro abaixo, unidade antes do valor, contador e ação à direita | Inputs locais |
| `CampoSenha` | `Campo` com o olho que mostra e esconde, e a sugestão certa do celular para senha guardada ou nova | Inputs locais |
| `Caixinha` | Concordância em um formulário, com o que falta escrito abaixo. Para ajustes, usar `Ferrolho` | Checkbox local |
| `Conquista` | Linha com `Plaquinha`, o que foi feito ou como conseguir e, no meio do caminho, a barra de progresso | Cartões de medalha |
| `Ferrolho` | Liga e desliga em uma linha da lista; o pino corre para a direita | `Switch` |
| `MensagemErro` | Falha ao enviar, logo acima do botão | `Alert.alert` de erro |
| `Podio` | Três portas de cabine, uma por colocado. Em edição encerrada, empate repete o número e iguala a altura | Pódio |
| `Classificacao` | Pódio, sua posição e lista; igual na firma e nas ligas | Listas do Ranking e das Ligas |
| `Rolo` | Suporte e rolo no topo do Cuiter; gira e afina com a rolagem | Banner do feed |
| `Picote` e `Serrilha` | Linha de destacar e fim cortado do papel; no Recibo e no Cuiter | Bordas de card |
| `Moeda` | A poopcoin em latão, igual nos dois temas | Emojis de moeda |
| `Recibo` | Papel com valores do registro | `PoopRewardModal` |
| `Holerite` | O ano inteiro em um papel; última página da Retrospectiva e imagem enviada | `YearInReviewShareCard` |
| `ImagemRanking` | Portas e lista na imagem enviada | `RankingShareCard` |
| `Cracha` | Identidade e edições vencidas, pendurado na parede com a louça da pessoa | Cabeçalho do perfil |
| `Comunicado` | Aviso da diretoria | Banner de anúncio |
| `Pagina` | Página dentro de uma área: cabeçalho com voltar e folha com rolagem. Sem louça, o cabeçalho é de tinta | Cabeçalhos locais |
| `Folheto` | Painel inferior para formulários e confirmação. `onFechou` avisa quando ele sumiu, para abrir outra tela no iOS | Modais centrais |
| `Aviso` | Faixa curta de resultado, some sozinha | `Alert.alert` de sucesso |
| `Vazio` | Estado vazio com uma ação | Textos soltos |
| `Secao` | Título, ação à direita e lista | Cabeçalhos de card |
| `Carregando` | Linhas de rejunte no lugar da lista | Indicadores giratórios |
| `BotaoIcone` | Área de toque de 44 com nome para leitor de tela | Ícones soltos |

**Estados de interação**: ao toque, o botão principal escurece e desce 1 px; a linha de lista ganha fundo `bancada`; o botão de texto perde o sublinhado. Foco de teclado: contorno de 2 px em `tinta` com 2 px de respiro. Desabilitado: fundo `bancada`, texto `tinta2` e **o motivo escrito** ("Aguarde 08:42", "Faltam 20 poopcoins").

**Confirmações destrutivas** continuam exigindo confirmação explícita, no `Folheto`, com o nome do que será apagado no botão.

---

## 5. Navegação

**Cinco abas**: Trono, Ranking, Cuiter, Moedas, Histórico. O Perfil abre pelo avatar no cabeçalho, presente em todas.

**O menu lateral sai.** Tudo que ele tem já existe em outro lugar ou ganha um lugar melhor:

| Hoje no menu | Passa para |
|---|---|
| Ligas | Ranking, seletor "Firma / Minhas ligas" |
| Tema, idioma, som | Perfil, "Som, luz e idioma" |
| Admin | Perfil, primeira linha da lista, visível só para admin |
| Sair e versão | Fim do Perfil: "Sobre o app" e "Sair da conta" |
| Som | Também ao lado do botão de registro, onde ele importa |

- Todas as rotas de `TabType` continuam. As notificações abrem os mesmos destinos.
- A sensação é a de andar por um corredor: cada porta tem sua cor, e a cor avisa onde você está antes do título.
- Voltar do Android: fecha painel, depois volta ao Trono, depois sai do app. Hoje não há tratamento.
- Trocar de aba é instantâneo, sem deslizamento.

---

## 6. Telas

**Trono.** Porta com trinco e riscos da sequência. Abaixo, valor teórico, pontos e poopcoins da visita, depois o botão. Em seguida: som, comunicado, rodada da semana, registros recentes, retrospectiva em uma linha e a frase "Sabedoria corporativa". A carteira e o convite para o Cuiter saem daqui, porque são abas a um toque. O botão fica na primeira dobra em qualquer estado, porque os avisos de horário entram no próprio trinco. Em cooldown, a contagem ocupa o lugar do valor. No almoço e na folga, a linha do som ganha um lembrete curto ("Expediente às 09:00") e o registro pede confirmação em um `Folheto`.

```
┌────────────────────┐
│ PrivadIn    sino ◯ │  porta
│      ( Livre )     │
│      (   ▮   )     │
│                    │
│ ||||/ ||||/ ||     │  12 dias seguidos
├────────────────────┤
│ R$ 2,84  +2.000 pts│  folha
│ [Registrar cagada] │
│ Descarga com som   │
│ Comunicado...      │
└────────────────────┘
```

**Recibo.** Papel que sai do suporte com pontos, poopcoins, tempo, valor teórico e sequência, os mesmos campos do modal atual. Termina com o risco do dia e "Glória ao trono".

**Ranking.** Três portas de cabine formam o pódio, com apelido em até duas linhas, título equipado, pontos e sequência ("13 dias, 16 sem"). Logo abaixo, uma faixa de tinta com sua posição e a distância até a pessoa à frente, calculada com dados já carregados. Depois, a lista. Só o seletor fica fixo ao rolar; busca e compartilhar viram ícones no cabeçalho.

*Começo da semana.* Na prática, quase todos passam dias com zero ponto, e hoje o pódio premia quem não registrou. Porta de quem tem zero fica "Vago", e essas pessoas aparecem abaixo, em "Sem registro nesta semana", sem número de posição. A faixa diz o que falta: "Um registro já vale o 2º lugar". É só apresentação; a ordem e os pontos não mudam.

**Perfil de um colega.** Tela cheia, com o mesmo crachá na louça que a pessoa escolheu, mais o nome e se ela administra o app. A gorjeta é a ação principal. O seletor tem três vistas:

- *Conquistas*: pontos da semana, melhor sequência, poopcoins e edições vencidas; as conquistas públicas, primeiro as feitas; os itens da Loja, com "Em uso". A lista de conquistas públicas e suas regras são as de antes, diferentes das do Histórico.
- *Sessões*: as 10 mais recentes, com quando, tempo, pontos e poopcoins. Observação e valor em reais ficam de fora, e a tela diz isso. O total "Sessões salvas" saiu porque contava só o que a tela buscava, no máximo 10.
- *Cuiter*: os 10 posts mais recentes, separados por picote.

"Ver como os colegas me veem", no Perfil, abre esta mesma tela sem a gorjeta. Falha de rede e conta excluída têm mensagens diferentes.

**Disputa de uma edição.** Abre ao tocar em uma plaquinha, no Perfil ou no perfil de colega. É o Ranking daquela rodada, na mesma parede azul: a plaquinha com quem venceu e com quantos pontos, a data do encerramento, as três portas, pessoas e pontos da rodada, e a lista a partir do 4º lugar. Quem terminou com zero fica em "Sem registro na rodada". Com mais de 8 pessoas, a lupa busca por nome. Edição anterior ao placar guardado diz isso, sem portas vagas.

**Minhas ligas.** Lista de ligas com sua posição na semana. Dentro de cada uma, o mesmo ranking da firma: nome, descrição, edição e "Convidar" ficam na parede, acima das portas. Convidar abre o código em tamanho de placar, com "Enviar convite" e "Copiar código"; a mesma folha aparece logo depois de criar a liga. No fim da lista ficam "Administrar liga" (nome, descrição, pessoas e exclusão) e "Sair da liga". Quem já administra uma liga não vê "Criar liga", e a tela diz por quê. Remover, excluir e sair confirmam no próprio `Folheto`, com o nome no botão.

**Cuiter.** O feed é papel que sai do rolo: posts separados por picote, sem caixa, e a parede rosa dos dois lados. O rolo fica preso no topo, com o papel pendurado: ele gira junto com o dedo, afina conforme os posts acabam e, no fim do feed, sobra o tubo de papelão. Depois do último post vem "Acabou o papel" e a borda serrilhada. Voltar ao topo enche o rolo de novo. Um feed que cabe na tela não gasta papel. A caixa de escrever ocupava 45% da tela, fixa; agora é a primeira linha do papel, com o custo real, e abre em `Folheto` com contador e botão "Publicar por 1 PC". O que foi escrito fica guardado se o painel fechar. Sem saldo, o botão diz quanto falta e há um caminho para Moedas. O selo de custo saiu de cada post.

As três reações continuam: coração, cocô e "kkk". A sua fica marcada em rosa e em negrito; se não salvar, ela volta ao que era e a tela avisa.

*Conversa.* É uma folha destacada, serrilhada nas duas pontas e sem rolo. Abre sobre o feed, que não perde a posição, e o voltar do Android leva de volta. Mostra o post, as respostas em ordem e a quem cada uma responde. Responder usa o mesmo `Folheto` do post, com o trecho citado. Quem escreveu, ou um admin, apaga com confirmação.

**Moedas.** Saldo na parede, com Enviar e Copiar meu ID. Se houver bônus de convite, a linha do saldo diz quanto dele só vale no Cuiter e na Loja. O seletor Extrato, Loja, Emissão prende no topo ao rolar, e a seção nova começa do começo.

*Extrato.* Minhas ou Da firma toda, com valores à direita: entrada em `livre` com "+", saída em tinta com "−", e sem sinal quando a moeda passou entre outras pessoas. Cada linha diz o que foi, de quem ou para quem, o recado entre aspas, quando e o hash, que copia ao tocar. Movimentação estornada leva a palavra "estornada".

*Loja.* O estoque é escrito ("Restam 2 de 20, 1 por pessoa") e fica em `ocupado` a partir de 3 unidades. Preço que subiu mostra "base 10", sem risco, porque preço riscado parece promoção. O botão diz a ação ou o motivo: Comprar, "Faltam 16 PC", Esgotado, Usar, Tirar. A compra confirma no `Folheto` com preço, saldo e quanto sobra; se o preço mudar com ele aberto, o número acompanha.

*Emissão.* Era a aba Métricas. Porcentagem do teto que já saiu, emitidas, queimadas, disponíveis, quanto rende um registro, quanto custa um post e a explicação da cadeia de blocos em três frases.

**Enviar poopcoins.** Um `Folheto` em três passos: para quem (lista de colegas ou ID), quanto (com valores prontos e recado) e conferir, com o saldo que sobra. O resultado aparece no mesmo painel. É o mesmo em Moedas, Ranking, Ligas, Cuiter e Perfil; quando a pessoa já foi escolhida, começa no segundo passo.

**Histórico.** Duas vistas no seletor, sobre a parede lilás: Números e Sessões.

*Números.* A parede traz as sessões por hora do dia em barras de louça, com o pico em tinta, o valor escrito em cima e a frase pronta: "Seu pico é às 14h". O gráfico mostra só o intervalo com sessões, em vez das 24 horas quase vazias. Quando duas horas empatam, a frase cita as duas; quando todas empatam, diz "Sem horário preferido". Tocar em uma barra troca a frase pela leitura daquela hora. Com muitas horas, os nomes aparecem de duas em duas ou de três em três, e o da barra marcada sempre aparece.

Abaixo, quatro números (por ano, média por sessão, desde o começo, tempo no trono) com a conta do ano por extenso, últimos 7 dias, dias que mais rendem e parcela no expediente. As conquistas vêm em dois grupos: as que faltam, da mais próxima para a mais distante, e as conquistadas, com `Plaquinha`.

*Sessões.* Lista por mês, com o total de cada mês, no lugar das páginas numeradas. Aparecem 20 por vez, com "Mostrar mais". Tocar em uma sessão abre um `Folheto` com os detalhes, Corrigir, Ver no mapa (quando há local) e Excluir. A correção mostra o valor antes e depois; a exclusão mostra o que será descontado. Os dois usam a mesma conta da gravação.

**Perfil.** Crachá com foto, título, chave para copiar, frase, pontos, sequência e edições vencidas em plaquinhas de latão, sobre a louça escolhida pela pessoa. Aparecem as três mais recentes e "e mais 5 edições vencidas", que abre a lista completa; tocar em uma abre a disputa.

Abaixo, um índice em lista no lugar das cinco abas, com o estado de cada área já na linha ("09:00 às 18:00", "R$ 17,05 por hora"): Administração (só admin), Ver como os colegas me veem, Identidade, Jornada, Salário, Meus itens, Retrospectiva, Convidar colegas; em "App e conta", Avisos de pontos, Som, luz e idioma, Segurança e dados, Sobre o app e Sair da conta. Os avisos têm uma opção só, então ligam e desligam no próprio índice.

Cada área abre em uma página sobre o índice, que continua na mesma posição. Voltar com mudanças não salvas pede confirmação.

- **Louça**: as sete cores antigas viram as sete louças. O valor gravado em `themeColor` não muda; a conversão fica em `src/utils/loucas.ts`. Quem nunca escolheu fica com a telha. Na página Identidade, a parede muda antes de salvar.
- **Foto**: a pessoa arrasta e aproxima, e o que aparece no quadro é o que é salvo. Antes o recorte era ignorado e ia a foto inteira. Ela é salva com 256 pixels de lado, em texto, no Firestore (`user_photos`), porque o projeto não tem Cloud Storage. Se o aparelho não conseguir recortar, a página pede outra foto ou um emoji. Quem tinha foto no Storage vê a inicial do nome e, em Identidade, o pedido para escolher de novo.
- **Jornada**: horário inválido e duração fora de 1 a 180 minutos aparecem no campo, em vez de virar 10 minutos sem aviso.
- **Saíram do Perfil**: a carteira, que repetia Moedas, e a etiqueta de ambiente, que agora só aparece em desenvolvimento, dentro de Sobre o app.

**Entrar.** A porta da cabine vista de fora: trinco grande cortado pela borda direita, "PrivadIn" e a frase do app à esquerda. O trinco mostra o que está acontecendo: fica "Livre" enquanto a pessoa escreve e gira para "Ocupado" enquanto o login ou o cadastro anda. Se falhar, volta a "Livre". Em inglês, a janela diz "Vacant" e "Occupied".

- Entrar e Criar conta ficam no mesmo seletor, e o e-mail e a senha escritos continuam ao trocar. O botão de entrar cabe na primeira dobra em 360 por 640.
- Os códigos de liga e de convite abrem por um link ("Tenho um código de liga"), porque quase ninguém usa em um login comum. Código de liga que não existe agora avisa depois de entrar; antes a falha não aparecia.
- Cada problema aparece no campo em que se resolve, com o cursor já nele. E-mail que já tem conta oferece "Entrar com este e-mail".
- Os termos abrem em um `Folheto` e aceitar ali já marca a caixinha.
- *Esqueci a senha* pede o e-mail e envia o link. Quem sabe a senha atual troca na hora, no mesmo painel.
- Saíram os três cards de propaganda, que empurravam o formulário, e o número de versão escrito à mão; o rodapé mostra a versão real.
- Os avisos de liga e de convite aparecem em um `Folheto` sobre o Trono, no lugar do alerta do sistema.
- Tudo o que se lê na entrada tem as duas línguas, inclusive os painéis e as falhas. O texto dos termos é o que a administração publicou.

**Notificações.** Um `Folheto` aberto pelo sino, com o que chegou enquanto o app estava aberto: pontos dos colegas e entradas de poopcoins. Com o app fechado, o celular recebe dois avisos, "Fulano pontuou" e "Edição XLVIII fechada". Não há servidor: quem os envia é o aparelho de quem pontuou ou de quem fechou a edição.

- As novas vêm primeiro, em fundo `bancada` e sob "3 novas"; as outras ficam em "Já vistas". Elas só passam a vistas quando o painel fecha. Antes, abrir já marcava tudo, e não dava para saber o que era novo; por isso o botão "Lidas" saiu.
- Cada linha diz quem ou o quê, há quanto tempo e o valor à direita. Uma transferência mostra quem enviou e o recado, com os mesmos nomes do Extrato. O toque leva ao Ranking, a Moedas ou ao Cuiter, conforme o tipo.
- "Limpar" apaga a lista só deste aparelho, sem confirmação, como antes. No navegador, o pedido de permissão aparece até ser respondido.

**Interditado.** O cartaz na porta quebrada, no lugar da tela que falhou: moldura vermelha, o que houve, "Recarregar" e o detalhe técnico em até três linhas. As abas continuam funcionando. Na Retrospectiva, que cobre as abas, há também "Fechar".

**Administração.** Abre pelo Perfil, em dois toques, como hoje. As nove abas horizontais viram um índice em três grupos, com o número principal de cada área à direita:

| Grupo | Áreas |
|---|---|
| Pessoas | Usuários, Cadastros, Ligas |
| Jogo | Registros, Competição, Fechar edição |
| Economia e controle | Poopcoins, Loja, Auditoria |

- **Usuários**: busca sem depender de acento, filtros (todos, ativos, banidos, admins) e uma linha por pessoa. Os sete botões que se repetiam em cada card ficam em um `Folheto` que abre ao tocar na pessoa, com o nome dela no título de cada passo. Banir vem por último, em `ocupado`.
- **Dar e tirar**: pontos e poopcoins usam um seletor "Dar / Tirar" e um número positivo, porque o teclado numérico do iPhone não tem sinal de menos. O saldo novo aparece antes de salvar. Poopcoins pedem motivo, e a tela diz que ele aparece no extrato da firma.
- **Cadastros**: só aparecem os filtros de situações que existem na lista.
- **Registros e Ligas**: o toque abre os detalhes, e excluir diz o que volta atrás. Se a conta de quem registrou não existe mais, só o registro sai.
- **Competição**: regras, faixas de bônus, termos e a exibição do ranking geral. O formulário carrega uma vez, e o que outro admin muda enquanto isso não apaga o que está sendo digitado.
- **Fechar edição**: mostra quem está na frente, diz o que acontece em quatro passos e mantém a confirmação por palavra ("RESETAR"). O botão só libera com a palavra certa. No fim, quem venceu, a edição que começou e quantas pessoas voltaram a zero.
- **Poopcoins**: a emissão, os registros antigos que ainda não renderam nada e o extrato da firma. Tocar em uma linha do extrato abre os detalhes, a cópia do hash e o estorno.
- **Loja**: preço de agora ao lado do preço base. O multiplicador virou "Aumento por venda", em %, e o formulário mostra o preço com o estoque cheio, pela metade e na última unidade.
- **Auditoria**: uma frase por ação, com filtros por assunto. As frases da Loja são gravadas pelo serviço e ficaram como estavam.
- Sair de um formulário mudado pergunta antes. Uma área que não carregou diz isso e oferece "Tentar de novo".
- As regras atuais ficam: ninguém bane nem rebaixa a si mesmo.

**Retrospectiva.** Uma volta pelo corredor, com uma cabine por assunto. Cada página tem a louça do ambiente de que fala, um objeto do app em tamanho de parede e, sempre no mesmo lugar, o número com o que ele conta.

| Página | Louça | Objeto |
|---|---|---|
| Abertura | Verde-água | Trinco: "Ocupado" enquanto as contas são feitas, depois gira e a janela mostra o ano |
| Total do ano | Lilás | Placa de banheiro com o trono. Sem registros, a porta vaga |
| Pago pela firma | Azul-corporativo | Um quadro por expediente de 8 horas passado no trono |
| Sessão mais longa | Telha | A mais longa e a média, na mesma régua |
| Mês mais ativo | Lilás | Barras dos 12 meses; tocar em uma troca a leitura |
| Maior sequência | Verde-água | Os riscos, ampliados |
| Ranking | Azul-piscina | A porta da melhor posição; em primeiro, com a plaquinha da edição |
| Cuiter | Rosa | O post mais popular em um pedaço do papel |
| Poopcoins | Caramelo | A moeda |
| Holerite | A louça da pessoa | O papel que vai na imagem, igual ao que será enviado |

- Avança e volta pelas setas, pelo toque na parede (o terço esquerdo volta) ou arrastando. "3 de 10" fica entre as setas, no lugar da barra de progresso de stories.
- Páginas sem dados não aparecem. Com menos de 3 registros, saem também as do valor, da sessão mais longa, do mês e da sequência.
- Se os registros do ano não carregarem, a tela diz isso e tenta de novo; antes, dizia "nenhum registro". Se faltar só ranking, Cuiter ou poopcoins, a última página avisa o que não carregou.

**Imagens para compartilhar.** 540 pontos de largura, em `src/components/imagens/`. Sempre com a luz acesa, seja qual for o tema de quem envia, e com texto de tamanho fixo.

- **Ranking**: três portas, do 4º ao 10º em lista, o trinco como marca. Usa o nome que aparece no app, e não o completo, e nenhuma foto. Quem está com zero não entra. A linha de quem envia fica marcada, sem "você", porque quem lê é outra pessoa. A aba Geral gera a imagem do ranking geral; antes, saía como semanal, com os pontos da semana na ordem do total.
- **Holerite do trono**: valor pago pela firma, sessões, tempo, mês mais ativo, melhor posição e maior sequência.
- Sem captura de imagem, como no navegador, vai o texto. Se nem ele abrir, a tela avisa.

Telas com mockup: Trono (livre, ocupado, escuro), Recibo, Ranking (claro, escuro, começo da semana), perfil de colega, Cuiter, Moedas, Loja, Histórico, Perfil, Entrar e Administração (índice, ações do usuário, fechar edição). Ligas, Notificações, Retrospectiva, as imagens e as outras áreas da Administração foram direto para o código, com as peças que já existiam.

---

## 7. Estados

| Estado | Tratamento |
|---|---|
| Carregando | Linhas de `rejunte` no lugar do conteúdo, sem brilho animado. Botão em curso troca o texto ("Registrando") e mantém a largura |
| Vazio | Uma frase e uma ação: "Ninguém registrou nesta rodada. Registrar cagada" |
| Sequência zerada | Porta limpa e "Registre hoje para o primeiro risco" |
| Erro de rede | Faixa no topo da folha com o que falhou e "Tentar de novo"; o que já carregou permanece |
| Erro de campo | Mensagem abaixo do campo, em `ocupado`, dizendo como corrigir |
| Sucesso | `Aviso` curto. Só o registro tem momento próprio |
| Bloqueado | Motivo escrito no próprio botão |
| Falha geral | Cartaz "Interditado", explicação e "Recarregar" |

---

## 8. Movimento

Um momento forte: **o registro**.

1. O pino gira 90° e a janela troca para "Ocupado" (cerca de 220 ms), junto com o som de descarga que já existe.
2. O recibo desce do suporte (cerca de 420 ms).
3. O risco do dia é traçado no recibo (cerca de 180 ms) e já está na porta quando ele fecha.

O confete multicolorido sai: o recibo e o risco dizem a mesma coisa com material próprio.

O resto só responde ao toque: painel sobe em 240 ms, reação cresce de leve, seletor troca sem deslizar. Nada anima sozinho em repouso, exceto o anel do cooldown, que acompanha o tempo real.

No Cuiter, o rolo responde à rolagem: as linhas de destacar giram na mesma medida em que o papel sobe, e param quando o dedo para.

Com "reduzir movimento" ligado, as trocas são imediatas e o rolo do Cuiter não gira, só afina. Tudo é feito com `Animated` do React Native. Vibração curta no trinco é opcional e exigiria uma dependência nativa.

---

## 9. Responsividade e acessibilidade

- **360 dp**: valor em 40 em vez de 56, riscos em uma fileira até 15 dias. Rótulos das cinco abas cabem sem reduzir a fonte.
- **390 a 430 dp**: referência dos mockups.
- **Altura**: o trinco vai de 248 a 150 conforme a altura da tela, para o botão ficar sempre na primeira dobra. Conferido em 360 por 640.
- **Tablet (iOS já permite)**: folha com no máximo 560 de largura, centralizada; parede ocupa toda a largura.
- Largura por `useWindowDimensions`, no lugar de `Dimensions.get` fixo no carregamento.
- **Toque**: mínimo de 44 por 44; botão principal com 58 de altura; linhas de 56 a 66.
- **Fonte do sistema**: textos crescem até 1,3 sem cortar; números de placar, até 1,15.
- **Leitor de tela**: o trinco é lido como estado ("Ocupado, faltam 8 minutos"); os riscos, como "12 dias seguidos"; cada ícone sem texto tem nome. A contagem não é anunciada a cada segundo.
- **Cor nunca sozinha**: estado tem palavra; entrada e saída de moedas têm sinal; posição tem número.

---

## 10. Implementação

Aprovada. Os itens 1 a 3 estão feitos; o 4 foi feito no navegador e falta em aparelho. No item 5, Ranking, Ligas, Moedas, o envio, Cuiter, Histórico, Perfil, o perfil de colega, Entrar, Notificações, a tela de falha, a Retrospectiva, as imagens e a Administração estão aprovados.

1. **Tokens**: `src/theme/` com cores dos dois temas, tipografia, espaço e raio. Fontes carregadas antes da primeira tela.
2. **Componentes de base**, em `src/components/ui/`: os que Trono, Ranking, Ligas, Moedas, Cuiter, Histórico e Perfil usam já existem. `Cracha` fica em `src/components/perfil/`.
3. **Tela representativa: Trono e Recibo.** Exercita quase todos os componentes e o fluxo central.
4. **Revisão visual** no navegador e depois em aparelho: 360 dp, tela alta, dois temas, fonte ampliada. Pausa para aprovação.
5. **Navegação e demais telas**: Ranking e Ligas, Moedas, Cuiter, Histórico, Perfil, Entrar, painéis, Retrospectiva, imagens, Administração.
6. **Controle de qualidade** por tela, com a lista abaixo.

Regras: regras de negócio e modelo de dados não mudam. Em `groupService`, a leitura de ligas passou a devolver a falha em vez de uma lista vazia, para a tela não dizer "Nenhuma liga ainda" sem conexão, e as mensagens usam "liga" no lugar de "grupo". Em `poopcoinService`, os dois ouvintes do extrato avisam quando falham, pelo mesmo motivo, e quatro mensagens de erro foram reescritas; preços, limites e gravações são os mesmos. Em `cuiterService`, responder a um post falhava sempre, porque a transação lia o post depois de gravar, e o Firestore recusa essa ordem; a leitura passou para o começo. Em `authService`, o app criava o perfil assim que a conta nascia, antes de o cadastro gravar o apelido: ficava o começo do e-mail como nome público, e um apelido repetido deixava um perfil órfão no ranking. Agora a sessão só conta como entrada quando o cadastro ou a troca de senha termina. As falhas de entrada ganharam um `codigo`, que a tela traduz. O aceite obrigatório de uma nova versão dos termos no login nunca aparecia, porque o app abria antes, e a cobrança está desligada em `TERMS_ENFORCEMENT_ENABLED`; saiu da tela. Em `yearInReviewService` e `editionService`, a falha ao buscar os dados do ano sobe para a tela. Em `usePoopNotifications`, os ouvintes eram refeitos a cada mudança no próprio perfil, inclusive saldo e pontos, e o que chegava nesse intervalo se perdia; agora só a troca de conta os refaz. As leituras do perfil de colega, dos posts, das sessões e da edição também avisam quando falham, em `cuiterService`, `poopService` e `editionService`. Em `poopService`, as contas de desconto e de taxa saíram para funções que a tela também usa; as regras são as mesmas. Telas novas e antigas convivem durante a migração. Antes de cada etapa, consultar a documentação do Expo 58.

Na Administração, em `adminService`: os ouvintes avisam quando falham; as faixas de bônus, que nunca eram lidas, agora chegam à tela, e salvar uma nova não apaga as outras; excluir registro ou liga de uma conta que não existe mais funciona. Em `poopcoinService`: a Loja vazia por falta de conexão não recria o catálogo inicial, e sete mensagens de erro foram reescritas.

**A verificar no aparelho**: barra de status clara sobre o cabeçalho da Administração, "Ver perfil" a partir do painel da pessoa no iOS, voltar do Android dentro das áreas da Administração, teclado sobre o `Folheto` nos formulários de liga, no envio e ao escrever no Cuiter, seletor de Moedas preso no topo ao rolar, voltar do Android dentro de uma liga, recorte da foto (galeria, câmera e arraste dentro do `Folheto`), voltar do Android dentro das áreas do Perfil, no perfil de colega e na disputa, gorjeta a partir do perfil de colega no iOS (o envio abre depois que a tela fecha), teclado e senha sugerida pelo celular em Entrar, lista longa de notificações rolando dentro do `Folheto`, teclado de senha, texto curvo do trinco em `react-native-svg` (alternativa: texto reto na janela), giro do pino, traço do risco no recibo, captura das imagens de compartilhar (fontes, texto curvo do trinco, tamanho do arquivo), arrastar entre as páginas da Retrospectiva.

**Lista por tela**: hierarquia, consistência, legibilidade, alinhamento, espaço, tamanhos de tela, vazio, carregando, erro, acessibilidade e personalidade. Teste final: sem o nome do app, a tela ainda parece do PrivadIn? Se não, volta para o desenho.

---

## 11. Decisões em aberto

| # | Decisão | Recomendação |
|---|---|---|
| 1 | Conceito "O banheiro da firma", com o trinco como assinatura | Aprovar. Riscos na porta já decididos |
| 2 | Tema inicial | Claro para quem nunca escolheu; quem já escolheu mantém a escolha |
| 3 | Cinco abas, sem menu lateral | Sim |
| 4 | Confete trocado por recibo e risco | Sim |
| 5 | Custo real no Cuiter, versão única, "sem" no lugar de "s", etiqueta de ambiente só em desenvolvimento | Corrigir durante o redesign, são defeitos de exibição |
| 6 | Traduzir o app inteiro para inglês | Tarefa separada; até lá, o idioma só aparece onde funciona |
| 7 | Ícone novo a partir do trinco, splash e tema "Sistema" | Próximo build das lojas, junto das capturas |
| 8 | Versão web antiga (`/src`, no Firebase Hosting) | Fora de uso. O hosting pode receber uma prévia web do app novo, em canal separado |
| 9 | Mesmo desempate no Trono e no Ranking | Feito: as duas telas buscam 60 pessoas (`TAMANHO_RANKING`) |
| 10 | Horário comercial seguir a jornada da pessoa | Decisão de regra: altera conquistas. Fora do redesign, a menos que você peça |
