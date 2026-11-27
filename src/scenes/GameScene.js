// src/scenes/GameScene.js — core board + AI + match logic
import { GAME } from "../../config/game.config.js";
import { LEVELS, MAX_LVL } from "../../config/levels.js";
import { t, applyI18n } from "../../config/locales.js";
import { openShareModal } from "../core/share.js";

const SKINS = {
  classic: { x:"#e74c3c", o:"#3498db", w:14, r:8 },
  neon:    { x:"#00ffcc", o:"#ff00aa", w:12, r:6 },
  wood:    { x:"#8b5a2b", o:"#d4a76a", w:16, r:10 }
};
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

export class GameScene extends Phaser.Scene {
  constructor(){ super("Game"); }

  create(){
    this.add.image(GAME.WIDTH/2, GAME.HEIGHT/2, "bg_main");

    // state
    this.level = this.loadProgress().unlocked || 1;
    this.board = new Array(9).fill(0);   // 0 empty, 1=X(player), 2=O(cpu)
    this.turn = 1;                       // player starts
    this.scoreP1 = 0;
    this.scoreP2 = 0;
    this.round = 0;
    this.busy = false;
    this.gameOver = false;
    this.skin = this.loadProgress().skin || "classic";

    this.drawBoard();
    this.bindHUD();
    this.updateHUD();

    // first time -> level select
    if(!this.loadProgress().started){
      this.loadProgress().started = true;
      this.saveProgress();
      this.showLevelSelect();
    } else {
      this.startLevel();
    }
  }

  // ---------- persistence ----------
  loadProgress(){
    try{
      const raw = localStorage.getItem(GAME.STORAGE_KEY);
      if(raw) return JSON.parse(raw);
    }catch(e){}
    return { unlocked:1, stars:{}, skin:"classic", started:false };
  }
  saveProgress(data){
    const toSave = data || this.loadProgress();
    localStorage.setItem(GAME.STORAGE_KEY, JSON.stringify(toSave));
  }

  // ---------- board rendering ----------
  drawBoard(){
    if(this.boardGraphics){ this.boardGraphics.clear(); }
    if(this.zoneGraphics){ this.zoneGraphics.clear(); }

    const cell = GAME.BOARD_CELL;
    const size = cell*3;
    const ox = (GAME.WIDTH - size)/2;
    const oy = (GAME.HEIGHT - size)/2 - 10;
    this.boardOX = ox; this.boardOY = oy;

    this.boardGraphics = this.add.graphics();
    // panel behind board
    this.boardGraphics.fillStyle(0x000000, 0.25);
    this.boardGraphics.fillRoundedRect(ox-14, oy-14, size+28, size+28, 18);
    this.boardGraphics.lineStyle(2, 0xffffff, 0.15);
    this.boardGraphics.strokeRoundedRect(ox-14, oy-14, size+28, size+28, 18);

    // 9 cells
    for(let i=0;i<9;i++){
      const r = Math.floor(i/3), c = i%3;
      const x = ox + c*cell, y = oy + r*cell;
      this.boardGraphics.fillStyle(0xffffff, 0.08);
      this.boardGraphics.fillRoundedRect(x+4, y+4, cell-8, cell-8, 12);
      this.boardGraphics.lineStyle(2, 0xffffff, 0.12);
      this.boardGraphics.strokeRoundedRect(x+4, y+4, cell-8, cell-8, 12);
    }

    // click zones
    this.zoneGraphics = this.add.graphics();
    this.input.off("pointerdown");
    this.input.on("pointerdown", (p)=>{
      if(this.busy || this.gameOver) return;
      const x = p.x - ox, y = p.y - oy;
      if(x<0||y<0||x>=size||y>=size) return;
      const c = Math.floor(x/cell), r = Math.floor(y/cell);
      const idx = r*3+c;
      if(this.board[idx]!==0) return;
      this.playerMove(idx);
    });
  }

  // ---------- pieces ----------
  drawPiece(idx, who){
    if(!this.pieces) this.pieces = {};
    const cell = GAME.BOARD_CELL;
    const r = Math.floor(idx/3), c = idx%3;
    const cx = this.boardOX + c*cell + cell/2;
    const cy = this.boardOY + r*cell + cell/2;
    const s = SKINS[this.skin];
    const off = 28;
    const g = this.add.graphics();
    this.pieces[idx] = g;
    this.tweens.addCounter({
      from:0, to:1, duration:220, ease:"Back.easeOut",
      onUpdate: t=>{
        g.clear();
        const scale = t.getValue();
        if(who===1){
          g.lineStyle(s.w, parseInt(s.x.slice(1),16), 1);
          g.lineBetween(cx-off*scale, cy-off*scale, cx+off*scale, cy+off*scale);
          g.lineBetween(cx-off*scale, cy+off*scale, cx+off*scale, cy-off*scale);
        } else {
          g.lineStyle(s.w, parseInt(s.o.slice(1),16), 1);
          g.strokeCircle(cx, cy, off*scale);
        }
      }
    });
    this.cameras.main.flash(80, who===1?231:52, who===1?76:152, who===1?60:219, false);
  }

  // ---------- flow ----------
  // start a new ROUND within the current match (score preserved)
  startMatch(){
    this.board = new Array(9).fill(0);
    this.turn = 1;
    this.gameOver = false;
    this.busy = false;
    if(this.pieces){
      Object.values(this.pieces).forEach(g=>g.destroy());
      this.pieces = {};
    }
    this.drawBoard();
    this.updateHUD();
  }
  // start a fresh LEVEL (score reset)
  startLevel(){
    this.scoreP1 = 0;
    this.scoreP2 = 0;
    this.startMatch();
    this.showTutoIfNeeded();
  }

  playerMove(idx){
    this.busy = true;
    this.board[idx] = 1;
    this.drawPiece(idx, 1);
    this.bleep(660);
    // auto-dismiss tutorial after first move
    const hint = document.getElementById("tuto-hint");
    if(hint) hint.classList.add("hidden");
    const result = this.checkBoard();
    if(result){ this.endRound(result); return; }
    this.turn = 2;
    this.updateHUD();
    this.time.delayedCall(GAME.AI_DELAY, ()=>this.aiMove());
  }

  aiMove(){
    if(this.gameOver) return;
    const lv = LEVELS[this.level-1] || LEVELS[0];
    const idx = this.pickAiMove(this.board, lv.strength, lv.mistake||0);
    if(idx==null){ this.endRound(0); return; }
    this.board[idx] = 2;
    this.drawPiece(idx, 2);
    this.bleep(440);
    const result = this.checkBoard();
    if(result){ this.endRound(result); return; }
    this.turn = 1;
    this.busy = false;
    this.updateHUD();
  }

  // ---------- AI ----------
  pickAiMove(board, strength, mistakeRate=0){
    const empty = board.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
    if(empty.length===0) return null;

    // CPU "mistake": randomly play a bad move on lower levels
    if(Math.random() < mistakeRate){
      return empty[Math.floor(Math.random()*empty.length)];
    }

    // win move
    for(const i of empty){
      board[i]=2;
      if(this.winnerOf(board)===2){ board[i]=0; return i; }
      board[i]=0;
    }
    // block player win
    for(const i of empty){
      board[i]=1;
      if(this.winnerOf(board)===1){ board[i]=0; return i; }
      board[i]=0;
    }
    if(strength<=1){ return empty[Math.floor(Math.random()*empty.length)]; }

    // center
    if(board[4]===0) return 4;
    // corners
    const corners = [0,2,6,8].filter(i=>board[i]===0);
    if(corners.length) return corners[Math.floor(Math.random()*corners.length)];
    // edges
    return empty[Math.floor(Math.random()*empty.length)];
  }

  winnerOf(b){
    for(const [a,c,d] of WIN_LINES){
      if(b[a]!==0 && b[a]===b[c] && b[c]===b[d]) return b[a];
    }
    return 0;
  }

  checkBoard(){
    const w = this.winnerOf(this.board);
    if(w) return w;
    if(this.board.every(v=>v!==0)) return 0; // draw
    return null;
  }

  // ---------- round / match end ----------
  endRound(result){
    this.busy = true;
    this.gameOver = true;
    if(result===1){ this.scoreP1++; this.bleep(880); this.emitConfetti(); }
    else if(result===2){ this.scoreP2++; this.bleep(220); }
    this.updateHUD();

    // draw: no points, just replay the round
    if(result===0){
      this.showToast(`${t("draw")}  (${this.scoreP1}:${this.scoreP2})`);
      this.time.delayedCall(1400, ()=>this.startMatch());
      return;
    }

    const p1Wins = this.scoreP1, p2Wins = this.scoreP2;
    if(p1Wins>=2 || p2Wins>=2){
      const playerWon = p1Wins>p2Wins;
      this.time.delayedCall(900, ()=>this.showMatchOver(playerWon, p1Wins, p2Wins));
    } else {
      const msg = result===1 ? t("victory") : t("defeat");
      this.showToast(`${msg}  (${p1Wins}:${p2Wins})`);
      this.time.delayedCall(1400, ()=>this.startMatch());
    }
  }

  // confetti burst at screen center
  emitConfetti(){
    if(!this._confettiTex){
      const g = this.make.graphics();
      g.fillStyle(0xffffff, 1);
      g.fillCircle(6, 6, 6);
      this._confettiTex = g.generateTexture("confetti");
      g.destroy();
    }
    const cx = GAME.WIDTH/2, cy = GAME.HEIGHT/2;
    const colors = [0xe74c3c,0xf39c12,0x2ecc71,0x3498db,0x9b59b6,0xf1c40f];
    for(let i=0;i<colors.length;i++){
      const p = this.add.particles(cx, cy, "confetti", {
        speed:{min:250,max:600},
        angle:{min:0,max:360},
        lifespan:{min:900,max:1600},
        scale:{start:0.7,end:0},
        quantity:14,
        tint:colors[i],
        emitting:false
      });
      p.explode(14);
      this.time.delayedCall(1800, ()=>p.destroy());
    }
  }

  // brief toast overlay
  showToast(text){
    const root = document.getElementById("modal-root");
    const toast = document.createElement("div");
    toast.style.cssText = "position:absolute;top:38%;left:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.75);color:#fff;padding:14px 28px;border-radius:14px;font-size:20px;font-weight:700;z-index:40;pointer-events:none;animation:popIn .2s;box-shadow:0 6px 20px rgba(0,0,0,.4)";
    toast.textContent = text;
    root.appendChild(toast);
    this.time.delayedCall(1300, ()=>toast.remove());
  }

  showMatchOver(playerWon, p1, p2){
    const prog = this.loadProgress();
    let stars = 0;
    if(playerWon){
      stars = (p1===2 && p2===0) ? 3 : 2;
      prog.stars[this.level] = Math.max(prog.stars[this.level]||0, stars);
      if(this.level < MAX_LVL) prog.unlocked = Math.max(prog.unlocked, this.level+1);
      this.saveProgress(prog);
      this.emitConfetti();
    }
    // SDK hooks
    if(window.pipysdk?.levelCleared && playerWon) window.pipysdk.levelCleared({ stars });
    if(window.pipysdk?.gameOver) window.pipysdk.gameOver({ won:playerWon, score:p1 });

    const title = playerWon ? t("victory") : t("defeat");
    const mask = document.createElement("div");
    mask.className = "modal-mask";
    const primaryBtn = (playerWon && this.level<MAX_LVL)
      ? `<button class="btn btn-primary" id="mo-next">${t("next_level")} →</button>`
      : `<button class="btn btn-primary" id="mo-replay">↻ ${t("restart")}</button>`;
    const rewardBtn = playerWon
      ? `<button class="btn btn-secondary" id="mo-double">⭐ ${t("reward_double")}</button>`
      : `<button class="btn btn-secondary" id="mo-revive">🔄 ${t("reward_revive")}</button>`;
    mask.innerHTML = `
      <div class="modal">
        <h2>${title}</h2>
        <p>${t("you")} ${p1} : ${p2} ${t("cpu")}</p>
        <p class="stars" style="font-size:30px;letter-spacing:6px">
          ${[1,2,3].map(i=>`<span class="star ${i<=stars?"on":""}">★</span>`).join("")}
        </p>
        <div class="modal-actions">
          ${primaryBtn}
          <div class="modal-secondary">
            ${rewardBtn}
            <button class="btn btn-secondary" id="mo-levels">☰ ${t("level_select")}</button>
            <button class="btn btn-secondary" id="mo-share">↗ ${t("share")}</button>
          </div>
        </div>
      </div>`;
    document.getElementById("modal-root").appendChild(mask);
    const bind = (id, fn)=>{ const el = mask.querySelector("#"+id); if(el) el.onclick = fn; };
    bind("mo-replay", ()=>{ mask.remove(); this.startLevel(); });
    bind("mo-levels", ()=>{ mask.remove(); this.showLevelSelect(); });
    bind("mo-next", ()=>{ mask.remove(); this.level++; this.saveProgress(); this.startLevel(); });
    bind("mo-share", ()=>openShareModal());
    // rewarded ad hooks
    const runRewarded = (type, onGrant)=>{
      if(window.pipysdk?.showRewarded){
        window.pipysdk.onAdStart?.();
        window.pipysdk.showRewarded(type).then(ok=>{
          window.pipysdk.onAdEnd?.();
          if(ok){ onGrant(); } else { alert(t("no_ad")); }
        });
      } else { alert(t("no_ad")); }
    };
    bind("mo-revive", ()=>runRewarded("revive", ()=>{ mask.remove(); this.startLevel(); }));
    bind("mo-double", ()=>runRewarded("doubleStars", ()=>{
      const prog = this.loadProgress();
      prog.stars[this.level] = Math.max(prog.stars[this.level]||0, 3);
      this.saveProgress();
      alert(t("ad_rewarded"));
      mask.remove();
    }));
  }

  // ---------- level select modal ----------
  showLevelSelect(){
    const prog = this.loadProgress();
    const mask = document.createElement("div");
    mask.className = "modal-mask";
    let cells = "";
    for(let i=1;i<=MAX_LVL;i++){
      const locked = i > prog.unlocked;
      const cleared = (prog.stars[i]||0)>0;
      const st = prog.stars[i]||0;
      cells += `<div class="level-cell ${locked?"locked":""} ${cleared?"cleared":""}" data-lv="${i}">
        ${locked?"🔒":i}<div class="mini-stars">${"★".repeat(st)||""}</div>
      </div>`;
    }
    mask.innerHTML = `
      <div class="modal">
        <h2>${t("level_select")}</h2>
        <div class="level-grid">${cells}</div>
        <div class="modal-actions">
          <div class="modal-secondary">
            <button class="btn btn-secondary" id="ls-shop">🛍 ${t("shop")}</button>
            <button class="btn btn-secondary" id="ls-share">↗ ${t("share")}</button>
          </div>
        </div>
      </div>`;
    document.getElementById("modal-root").appendChild(mask);
    mask.querySelectorAll(".level-cell").forEach(c=>{
      c.onclick = ()=>{
        if(c.classList.contains("locked")) return;
        this.level = parseInt(c.dataset.lv);
        this.saveProgress();
        mask.remove();
        this.startLevel();
      };
    });
    mask.querySelector("#ls-shop").onclick = ()=>{ mask.remove(); this.showShop(); };
    mask.querySelector("#ls-share").onclick = ()=>openShareModal();
  }

  // ---------- shop / skins ----------
  showShop(){
    const prog = this.loadProgress();
    const mask = document.createElement("div");
    mask.className = "modal-mask";
    const skinNames = { classic:t("skin_classic"), neon:t("skin_neon"), wood:t("skin_wood") };
    let cards = "";
    for(const k of Object.keys(SKINS)){
      const s = SKINS[k];
      cards += `<div class="skin-card ${prog.skin===k?"selected":""}" data-skin="${k}">
        <div class="skin-preview">
          <span style="color:${s.x}">✕</span>
          <span style="color:${s.o}">◯</span>
        </div>
        <div class="skin-name">${skinNames[k]}</div>
      </div>`;
    }
    mask.innerHTML = `<div class="modal">
      <h2>${t("shop")}</h2>
      <div class="skin-row">${cards}</div>
      <div class="modal-actions">
        <button class="btn btn-primary" id="shop-back">← ${t("back")}</button>
      </div>
    </div>`;
    document.getElementById("modal-root").appendChild(mask);
    mask.querySelectorAll(".skin-card").forEach(c=>{
      c.onclick = ()=>{
        prog.skin = c.dataset.skin;
        this.skin = c.dataset.skin;
        this.saveProgress();
        mask.remove();
        this.drawBoard();
        this.showLevelSelect();
      };
    });
    mask.querySelector("#shop-back").onclick = ()=>{ mask.remove(); this.showLevelSelect(); };
  }

  // ---------- tutorial ----------
  showTutoIfNeeded(){
    if(localStorage.getItem("ttt_tuto_done")) return;
    const hint = document.getElementById("tuto-hint");
    hint.classList.remove("hidden");
    document.getElementById("btn-tuto-ok").onclick = ()=>{
      hint.classList.add("hidden");
      localStorage.setItem("ttt_tuto_done","1");
    };
  }

  // ---------- HUD ----------
  bindHUD(){
    const pause = document.getElementById("btn-pause");
    pause.classList.remove("hidden");
    pause.onclick = ()=>{
      const mask = document.createElement("div");
      mask.className = "modal-mask";
      mask.innerHTML = `<div class="modal">
        <h2>${t("game_over")}</h2>
        <div class="modal-actions">
          <button class="btn btn-primary" id="p-resume">▶ ${t("continue")}</button>
          <div class="modal-secondary">
            <button class="btn btn-secondary" id="p-levels">☰ ${t("level_select")}</button>
            <button class="btn btn-secondary" id="p-shop">🛍 ${t("shop")}</button>
          </div>
        </div></div>`;
      document.getElementById("modal-root").appendChild(mask);
      mask.querySelector("#p-resume").onclick = ()=>mask.remove();
      mask.querySelector("#p-levels").onclick = ()=>{ mask.remove(); this.showLevelSelect(); };
      mask.querySelector("#p-shop").onclick = ()=>{ mask.remove(); this.showShop(); };
    };
    document.getElementById("top-hud").classList.remove("hidden");
    document.getElementById("level-hud").classList.remove("hidden");
    applyI18n();
  }
  updateHUD(){
    document.getElementById("score-p1-val").textContent = this.scoreP1;
    document.getElementById("score-p2-val").textContent = this.scoreP2;
    document.getElementById("level-label").textContent = `${t("level")} ${this.level}`;
    const badge = document.getElementById("turn-badge");
    if(this.turn===1){ badge.textContent = t("you"); badge.classList.remove("cpu"); }
    else { badge.textContent = t("cpu"); badge.classList.add("cpu"); }
    const st = (this.loadProgress().stars[this.level])||0;
    document.querySelectorAll("#stars-hud .star").forEach((el,i)=>{
      el.classList.toggle("on", i<st);
    });
  }

  // ---------- tiny bleep via WebAudio ----------
  bleep(freq){
    try{
      if(!this._actx){ this._actx = new (window.AudioContext||window.webkitAudioContext)(); }
      const o = this._actx.createOscillator(), g = this._actx.createGain();
      o.frequency.value = freq; o.type="square";
      g.gain.setValueAtTime(0.05, this._actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, this._actx.currentTime+0.15);
      o.connect(g); g.connect(this._actx.destination);
      o.start(); o.stop(this._actx.currentTime+0.16);
    }catch(e){}
  }
}
