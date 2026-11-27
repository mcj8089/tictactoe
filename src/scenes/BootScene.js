// src/scenes/BootScene.js — preload assets, show boot progress
import { GAME } from "../../config/game.config.js";
import { applyI18n } from "../../config/locales.js";

export class BootScene extends Phaser.Scene {
  constructor(){ super("Boot"); }
  preload(){
    applyI18n();
    const bar = document.getElementById("boot-bar");
    this.load.image("bg_main", "assets/images/bg_main.png");
    this.load.on("progress", p=>{ if(bar) bar.style.width = Math.round(p*100)+"%"; });
    this.load.on("complete", ()=>{
      const boot = document.getElementById("boot-screen");
      if(boot){ boot.style.transition="opacity .4s"; boot.style.opacity="0";
        setTimeout(()=>boot.remove(), 400); }
    });
  }
  create(){
    this.scene.start("Game");
  }
}
