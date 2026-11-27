// config/domains.config.js — domain lock
const ALLOWED = ["localhost","127.0.0.1","pipygames.com","www.pipygames.com"];
export function enforceDomainLock(){
  const host = location.hostname.toLowerCase();
  if(ALLOWED.some(a=>host===a || host.endsWith("."+a))) return;
  setTimeout(()=>{ location.href = "https://pipygames.com"; }, 3000);
}
