// src/core/share.js — 10-platform share with nickname flow
import { t } from "../../config/locales.js";

const SHARE_URL = "https://pipygames.com/games/tictactoe";

function platformLinks(platform, text, url){
  const e = encodeURIComponent(text), u = encodeURIComponent(url);
  switch(platform){
    case "facebook": return `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${e}`;
    case "twitter":  return `https://twitter.com/intent/tweet?text=${e}&url=${u}`;
    case "reddit":   return `https://www.reddit.com/submit?title=${e}&url=${u}`;
    case "linkedin": return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    case "whatsapp": return `https://wa.me/?text=${e}%20${u}`;
    case "telegram": return `https://t.me/share/url?url=${u}&text=${e}`;
    case "discord":  return null; // copy text
    case "youtube":  return null;
    case "tiktok":   return null;
    case "instagram": return null;
  }
}

export function openShareModal(){
  const root = document.getElementById("modal-root");
  // ask nickname first
  const nick = prompt(t("nickname_prompt"), t("default_nick")) || t("default_nick");
  const text = `${nick} ${t("invite_friend")}`;

  const mask = document.createElement("div");
  mask.className = "modal-mask";
  mask.innerHTML = `
    <div class="modal">
      <h2>${t("share")}</h2>
      <p>${text}</p>
      <div class="share-grid">
        <button class="share-btn" data-p="facebook" title="Facebook">📘</button>
        <button class="share-btn" data-p="twitter" title="X / Twitter">🐦</button>
        <button class="share-btn" data-p="reddit" title="Reddit">👽</button>
        <button class="share-btn" data-p="discord" title="Discord">💬</button>
        <button class="share-btn" data-p="whatsapp" title="WhatsApp">💬</button>
        <button class="share-btn" data-p="telegram" title="Telegram">✈️</button>
        <button class="share-btn" data-p="linkedin" title="LinkedIn">💼</button>
        <button class="share-btn" data-p="youtube" title="YouTube">▶️</button>
        <button class="share-btn" data-p="tiktok" title="TikTok">🎵</button>
        <button class="share-btn" data-p="instagram" title="Instagram">📷</button>
      </div>
      <div class="row" style="margin-top:16px"><button class="btn btn-primary" id="share-close">✕ ${t("close")}</button></div>
    </div>`;
  root.appendChild(mask);

  mask.querySelectorAll(".share-btn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const p = btn.dataset.p;
      const link = platformLinks(p, text, SHARE_URL);
      if(link){ window.open(link, "_blank", "noopener"); }
      else {
        navigator.clipboard?.writeText(`${text} ${SHARE_URL}`);
        alert("Copied to clipboard!");
      }
      // SDK event hook
      if(window.pipysdk?.logEvent) window.pipysdk.logEvent("share", { platform:p });
    });
  });
  mask.querySelector("#share-close").addEventListener("click", ()=>mask.remove());
  mask.addEventListener("click", e=>{ if(e.target===mask) mask.remove(); });
}
