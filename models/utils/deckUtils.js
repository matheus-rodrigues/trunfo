export function generateDeck() {
  const suits = ["♣", "♥", "♦", "♠"];
  const values = [
    "A",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "J",
    "Q",
    "K",
  ];

  const deck = [];
  for (const suit of suits) {
    for (const value of values) {
      deck.push({
        value,
        suit,
        color: suit === "♥" || suit === "♦" ? "red" : "black",
      });
    }
  }

  return shuffle(deck);
}

// Fisher–Yates, também usado na reciclagem do descarte.
export function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
