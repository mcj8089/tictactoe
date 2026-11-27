// config/locales.js — en default, zh fallback; no language switch button
export const LOCALES = {
  en: {
    you: "You",
    cpu: "CPU",
    level: "Level",
    tuto_hint: "Tap an empty cell to place your X",
    got_it: "Got it",
    play: "Play",
    continue: "Continue",
    restart: "Restart",
    next_level: "Next Level",
    level_select: "Levels",
    shop: "Shop",
    victory: "You Win!",
    defeat: "CPU Wins",
    draw: "Draw",
    game_over: "Game Over",
    close: "Close",
    share: "Share",
    invite_friend: "Invite a friend to play Tic Tac Toe!",
    nickname_prompt: "Enter your nickname:",
    default_nick: "Player",
    skin_classic: "Classic",
    skin_neon: "Neon",
    skin_wood: "Wood",
    reward_revive: "Watch ad to continue?",
    reward_double: "Watch ad for double stars?",
    ad_rewarded: "Thanks for watching!",
    no_ad: "Ad unavailable right now",
    back: "Back"
  },
  zh: {
    you: "你",
    cpu: "电脑",
    level: "关卡",
    tuto_hint: "点击空格落下你的 X",
    got_it: "知道了",
    play: "开始",
    continue: "继续",
    restart: "重玩",
    next_level: "下一关",
    level_select: "选关",
    shop: "商店",
    victory: "你赢了！",
    defeat: "电脑获胜",
    draw: "平局",
    game_over: "游戏结束",
    close: "关闭",
    share: "分享",
    invite_friend: "邀请朋友来玩井字棋！",
    nickname_prompt: "输入你的昵称：",
    default_nick: "玩家",
    skin_classic: "经典",
    skin_neon: "霓虹",
    skin_wood: "木纹",
    reward_revive: "看广告继续本局？",
    reward_double: "看广告获得双倍星星？",
    ad_rewarded: "感谢观看！",
    no_ad: "暂无广告",
    back: "返回"
  }
};

let _lang = "en";
export function setLang(l){ if(LOCALES[l]) _lang = l; }
export function t(key){ return LOCALES[_lang]?.[key] ?? LOCALES.en[key] ?? key; }
export function applyI18n(root=document){
  root.querySelectorAll("[data-i18n]").forEach(el=>{
    el.textContent = t(el.getAttribute("data-i18n"));
  });
}
