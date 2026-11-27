// config/game.config.js
export const GAME = {
  SLUG: "tictactoe",
  NAME: "Tic Tac Toe",
  NAME_ZH: "井字棋",
  THEME: "#f39c12",
  WIDTH: 960,
  HEIGHT: 540,
  BOARD_CELL: 120,          // px per cell
  BOARD_OFFSET_X: 0,        // centered in GameScene
  BOARD_OFFSET_Y: 0,
  MAX_ROUND: 3,             // best of 3 (first to 2 wins the match)
  AI_DELAY: 600,            // ms between AI moves
  STORAGE_KEY: "ttt_save_v1",
  AUDIO: []                 // no bundled audio; use WebAudio bleeps
};
