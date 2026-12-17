# Trunfo

Duelo de cartas em primeira pessoa para dois gatos. Crie uma sala e compartilhe o convite, entre na fila aleatória ou treine contra Fagulha. O treino usa a mesma mesa e as mesmas regras do duelo. Fagulha escolhe uma das jogadas que mais causam dano, sem consultar a mão ou as missões do rival.

## Jogar localmente

Com Node.js 22.14 ou superior e npm, execute na raiz do repositório

```sh
npm ci
npm start
```

Abra [localhost:3000](http://localhost:3000). Para simular uma dupla, crie uma sala e abra o convite em outra aba. A sessão fica em `sessionStorage` e só o nome e a preferência de som ficam em `localStorage`.

- `npm run dev` reinicia o servidor ao editar o código do backend.
- `npm test` executa os testes de regras, baralho e rede.
- `npm run test:smoke` inicia servidores em portas temporárias e testa os clientes Socket.IO. Não exige servidor prévio.
- `PORT` define a porta HTTP. O caminho `/health` retorna o estado do processo.

## Regras

1. Cada gato começa com 50 de vida, quatro cartas e três missões secretas, uma de cada dificuldade. O primeiro jogador da sala começa. Na revanche, os gatos recuperam toda a vida e a ordem se inverte.
2. Selecione uma carta e depois um dos cinco espaços vazios. Com a mesa cheia, substitua qualquer carta que esteja desbloqueada. As duas posições usadas mais recentemente ficam protegidas. A mão é reposta a cada jogada. Quando o monte acaba, os descartes voltam embaralhados.
3. Cada missão concluída causa dano ao rival, mesmo fora do seu turno. Missões simultâneas somam dano. Os dois gatos podem atacar na mesma jogada. O número dourado em cada posição prevê apenas o seu ataque. Toda missão concluída é substituída por outra do mesmo nível que ainda não esteja resolvida. Uma vez por partida, você pode trocar uma missão na sua vez e ainda jogar.
4. J, Q e K valem 11, 12 e 13. O Ás é alto para comparação e ímpar para paridade. Pode abrir ou fechar sequências, sem ligar K a 2. Só importa a posição das cartas quando a descrição diz isso.
5. O gato que ficar sem vida perde. Os ataques são simultâneos. Se ambos chegarem a zero na mesma jogada, o nocaute duplo encerra a partida em empate. A revanche online exige o aceite dos dois.

O dano total que cada gato causa na jogada define seu golpe. De 1 a 4 sai uma patada, de 5 a 9 uma garrafada e de 10 em diante uma marretada. O golpe é visual e não multiplica o dano.

O [catálogo de 43 missões](models/utils/missionUtils.js) reúne descrições, valores de dano e critérios de progresso. O servidor usa as mesmas regras para prever e aplicar dano.

## Operação no Render

O [Blueprint](render.yaml) descreve um serviço web Node na branch `main`. Para o serviço já existente, confira a branch e aplique os campos abaixo nas configurações dele. Importar um Blueprint à parte pode criar outro serviço.

| Campo | Valor |
| --- | --- |
| Build | `npm ci --include=dev && npm test && npm prune --omit=dev` |
| Start | `npm start` |
| Health check | `/health` |
| Ambiente | `NODE_ENV=production` |
| Node | Versão fixada em `.node-version` |
| Instâncias | 1 |

O build para se algum teste falhar. Após o deploy, confira a rota de saúde e faça uma partida em duas abas. O jogo usa HTTP e Socket.IO no mesmo domínio. O Render fornece a porta e o servidor escuta em `0.0.0.0`. Em caso de falha, restaure o último deploy funcional no painel.

**Limite de persistência.** Salas e tokens vivem na memória do processo. A mesa pausa por até dois minutos quando alguém perde a conexão. Recarregar a aba recupera a partida durante esse intervalo. Sair pelo botão encerra a sala para todos. Salas sem jogadas expiram após 30 minutos. Reinícios, deploys e suspensão da instância encerram as partidas. Para usar múltiplas instâncias, será necessário compartilhar o estado das salas e coordenar as conexões.

## Recursos visuais

A [arena](public/arena) e as [cartas](public/game/cards.js) são desenhadas em Canvas. A cena usa uma grade de 270 pixels de altura. A parede e a mesa são desenhadas uma vez por tamanho de tela. Cada jogador vê as próprias patas, as cartas e o gato rival à frente. Os dois mantêm as cores na revanche. A preferência de movimento reduzido do sistema desativa as animações sem ocultar o dano recebido. DM Sans e Jersey 10 são servidas localmente com as [licenças](public/fonts/) SIL Open Font License.

O [baralho anterior](docs/PlayingCards.svg) e a [primeira ilustração do Gato](docs/gato.webp) estão preservados na pasta de referência.
