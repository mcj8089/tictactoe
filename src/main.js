// src/main.js — Phaser entry
import { enforceDomainLock } from "../config/domains.config.js";
import { GAME } from "../config/game.config.js";
import { BootScene } from "./scenes/BootScene.js";
import { GameScene } from "./scenes/GameScene.js";

enforceDomainLock();

const config = {
  type: Phaser.AUTO,
  parent: "game-root",
  width: GAME.WIDTH,
  height: GAME.HEIGHT,
  backgroundColor: "#3a2a1a",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [BootScene, GameScene]
};

window.addEventListener("error", (e)=>{
  console.error("[game error]", e.message, e.filename, e.lineno);
  const bar = document.getElementById("boot-bar");
  if(bar) bar.style.background = "#e74c3c";
});

new Phaser.Game(config);
