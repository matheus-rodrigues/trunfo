import { generateDeck, shuffle } from "./utils/deckUtils.js";
import {
  getInitialMissions,
  getNewMissionOfSameDifficulty,
  checkMissionCompleted,
  progress,
} from "./utils/missionUtils.js";

export const MAX_HP = 50;
const summary = ({ id, name, hp, cat, disconnected }) => ({
  id,
  name,
  hp,
  cat,
  disconnected,
});

export class GameModel {
  constructor() {
    this.players = {};
    this.deck = generateDeck();
    this.board = Array(5).fill(null);
    this.currentTurn = null;
    this.lockedSlots = [];
    this.turnCount = 1;
    this.moveHistory = [];
    this.gameOver = false;
    this.winner = null;
    this.discardPile = [];
    this.lastMove = null;
  }

  drawCard() {
    if (!this.deck.length) {
      this.deck = shuffle(this.discardPile);
      this.discardPile = [];
    }
    return this.deck.pop() ?? null;
  }

  addPlayer(id, name = "Jogador") {
    if (this.players[id]) {
      this.players[id].disconnected = false;
      return;
    }
    const [first, second] = Object.values(this.players);
    if (second) return;
    const exclude = Object.fromEntries(
      (first?.missions ?? []).map((m) => [m.difficulty, [m.type]]),
    );
    this.players[id] = {
      id,
      name,
      hand: Array.from({ length: 4 }, () => this.drawCard()),
      missions: getInitialMissions(exclude),
      completedMissions: [],
      hp: MAX_HP,
      cat: first ? "tabby" : "shadow",
      disconnected: false,
      canSwap: true,
    };
    if (first) this.currentTurn = first.id;
  }

  removePlayer(id) {
    if (this.players[id]) this.players[id].disconnected = true;
  }

  isReady() {
    return (
      Object.values(this.players).filter((p) => !p.disconnected).length === 2
    );
  }

  turnError(id) {
    if (this.gameOver) return "O jogo já terminou!";
    if (!this.isReady()) return "Aguarde o outro jogador voltar.";
    if (id !== this.currentTurn) return "Não é a sua vez!";
  }

  replacement(player, mission) {
    const rival = Object.values(this.players).find((p) => p !== player);
    return getNewMissionOfSameDifficulty(
      mission,
      this.board,
      rival.missions.map((m) => m.type),
    );
  }

  swapMission(id, index) {
    const error = this.turnError(id);
    if (error) return { error };
    const player = this.players[id];
    if (!player.canSwap || !Number.isInteger(index) || !player.missions[index])
      return { error: "Troca indisponível." };
    const next = this.replacement(player, player.missions[index]);
    if (!next) return { error: "Tente trocar outra missão." };
    player.missions[index] = next;
    player.canSwap = false;
    return { success: true };
  }

  slotError(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.board.length)
      return "Posição na mesa inválida!";
    if (this.board[index] && this.board.includes(null))
      return "Só é possível substituir cartas quando a mesa estiver cheia!";
    if (this.lockedSlots.includes(index)) return "Este espaço está bloqueado!";
  }

  // Somente as missões de quem consulta participam da prévia.
  previews(player) {
    return player.hand.map((card) =>
      this.board.map((_, slot) => {
        if (this.slotError(slot)) return null;
        const board = this.board.with(slot, card);
        return player.missions.reduce(
          (score, m) =>
            score + (checkMissionCompleted(board, m) ? m.points : 0),
          0,
        );
      }),
    );
  }

  playCard(id, cardIndex, slotIndex) {
    const error = this.turnError(id) ?? this.slotError(slotIndex);
    if (error) return { error };
    const player = this.players[id];
    if (!Number.isInteger(cardIndex) || !player.hand[cardIndex])
      return { error: "Índice de carta inválido!" };

    const [card] = player.hand.splice(cardIndex, 1);
    if (this.board[slotIndex]) this.discardPile.push(this.board[slotIndex]);
    this.board[slotIndex] = card;
    this.moveHistory.push(slotIndex);
    this.moveHistory = this.moveHistory.slice(-20);
    // Uma posição bloqueada nunca pode ser repetida em jogadas consecutivas.
    if (this.board.every(Boolean))
      this.lockedSlots = this.moveHistory.slice(-2);
    const drawn = this.drawCard();
    if (drawn) player.hand.push(drawn);

    const players = Object.values(this.players);
    const completedMissions = [];
    const damage = Object.fromEntries(players.map((p) => [p.id, 0]));
    for (const p of players) {
      p.missions = p.missions.map((mission) => {
        if (!checkMissionCompleted(this.board, mission)) return mission;
        const target = players.find((other) => other !== p);
        damage[target.id] += mission.points;
        p.completedMissions.push(mission);
        completedMissions.push({ playerId: p.id, playerName: p.name, mission });
        return this.replacement(p, mission);
      });
    }

    // Só resolva o nocaute depois de calcular todos os golpes da mesa.
    for (const p of players) p.hp = Math.max(0, p.hp - damage[p.id]);
    this.lastMove = { id, card, slotIndex, completedMissions, damage };
    this.turnCount++;
    this.gameOver = players.some((p) => p.hp === 0);
    const survivor = players.find((p) => p.hp > 0);
    this.winner = this.gameOver && survivor ? summary(survivor) : null;
    this.currentTurn = this.gameOver
      ? null
      : players.find((p) => p.id !== id).id;
    return {
      success: true,
      completedMissions,
      gameOver: this.gameOver,
      winner: this.winner,
    };
  }

  getState(viewerId) {
    const players = {};
    for (const p of Object.values(this.players)) {
      players[p.id] = summary(p);
      if (p.id === viewerId) {
        Object.assign(players[p.id], {
          hand: p.hand,
          canSwap: p.canSwap,
          missions: p.missions.map((m) => ({
            ...m,
            progress: progress(this.board, m),
          })),
          previews:
            this.currentTurn === p.id && this.isReady() ? this.previews(p) : [],
        });
      }
    }
    return {
      board: this.board,
      players,
      currentTurn: this.currentTurn,
      lockedSlots: this.lockedSlots,
      turnCount: this.turnCount,
      gameOver: this.gameOver,
      winner: this.winner,
      maxHp: MAX_HP,
      lastMove: this.lastMove,
    };
  }
}
