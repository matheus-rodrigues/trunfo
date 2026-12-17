# Trunfo

Duelo de cartas em português para duas pessoas. Crie uma sala e compartilhe o convite, entre na fila aleatória ou treine contra o Gato. O treino usa a mesma mesa e as mesmas regras do duelo. O Gato escolhe uma das jogadas que mais pontuam para ele, sem consultar a mão ou as missões do rival.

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

1. Cada pessoa recebe quatro cartas e três missões secretas, uma de cada dificuldade. O primeiro jogador da sala começa. Na revanche, a ordem se inverte.
2. Selecione uma carta e depois um dos cinco espaços vazios. Com a mesa cheia, substitua qualquer carta que esteja desbloqueada. As duas posições usadas mais recentemente ficam protegidas. A mão é reposta a cada jogada. Quando o monte acaba, os descartes voltam embaralhados.
3. A mesa vale para os dois. Os dois podem pontuar na mesma jogada. O número dourado em cada posição prevê apenas os seus pontos. Toda missão concluída é substituída por outra do mesmo nível que ainda não esteja resolvida. Uma vez por partida, você pode trocar uma missão na sua vez e ainda jogar.
4. J, Q e K valem 11, 12 e 13. O Ás é alto para comparação e ímpar para paridade. Pode abrir ou fechar sequências, sem ligar K a 2. Só importa a posição das cartas quando a descrição diz isso.
5. Vence quem tiver o maior placar a partir de 50 pontos. Em caso de empate, a partida segue até o desempate. A revanche online exige o aceite dos dois.

O [catálogo de 43 missões](models/utils/missionUtils.js) reúne descrições, pontos e critérios de progresso. O mesmo cálculo produz a prévia e a pontuação no servidor.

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

O baralho SVG original tem as fileiras de paus, copas, espadas e ouros. O [Gato](public/src/gato.webp) foi criado com o gerador de imagens integrado ([prompt](docs/gato-prompt.txt)). DM Sans, Fraunces e Shrikhand são servidas localmente com as [licenças](public/fonts/) do SIL Open Font License.
