// Versioned match configuration. Keep this file data-only and independent of the renderer.
window.PEN_MATCH_RULES = Object.freeze({
  version: 1,
  shared: Object.freeze({
    matchWin: "first-to-target",
    roundStarter: "random",
    turnOrder: "alternate-after-each-round",
    simultaneousKnockout: "replay-round",
  }),
  modes: Object.freeze({
    bench: Object.freeze({
      id: "bench",
      players: 2,
      opponentType: "ai",
      targetScore: 3,
      competitive: false,
      rewards: Object.freeze({
        winInkCoins: 10,
        unlockOpponentPen: true,
        collectionCompleteBonus: 100,
      }),
    }),
    duo: Object.freeze({
      id: "duo",
      players: 2,
      opponentType: "local-player",
      targetScore: 3,
      competitive: false,
      rewards: Object.freeze({
        winInkCoins: 0,
        unlockOpponentPen: false,
        collectionCompleteBonus: 0,
      }),
    }),
  }),
});
