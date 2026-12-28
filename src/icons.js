'use strict';
const glyphs={
  back:'<path d="M10 5 3 12l7 7M3 12h18"/>',
 share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/>',
 album:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M14 7l1.2 3.8L18 12l-2.8 1.2L14 17l-1.2-3.8L10 12l2.8-1.2z"/>',
  photo:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="M3 18l5-5 3 3 5-6 5 6"/>',
  history:'<path d="M3 4v6h6M3.4 10A9 9 0 1 1 4 16M12 7v5l3.5 2.3"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 .2c0 2.7-3 2.4-3 4.7M12 17h.01"/>',
  settings:'<path d="M9.5 4.4 10.2 2h3.6l.7 2.4 2.2 1.3 2.5-.6 1.8 3.1-1.7 1.9v3.8l1.7 1.9-1.8 3.1-2.5-.6-2.2 1.3-.7 2.4h-3.6l-.7-2.4-2.2-1.3-2.5.6L3 15.8l1.7-1.9v-3.8L3 8.2l1.8-3.1 2.5.6z"/><circle cx="12" cy="12" r="3.3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 7.9v-.1"/>',
  edit:'<path d="m4 16-1 5 5-1L21 7l-4-4zM14 6l4 4M12 21h9"/>',
  adjust:'<path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.2"/><circle cx="15" cy="17" r="2.2"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  calc:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8.5 6h7M8.5 11h.2m3.2 0h.2m3.2 0h.2m-7 3.5h.2m3.2 0h.2m3.2 0h.2M8.5 18h.2m3.2 0h.2m3.2 0h.2"/>',
  chart:'<path d="M4 20v-8M10 20V4m6 16V9m5 11v-5"/>',
  batch:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  star:'<path fill="currentColor" stroke="none" d="m12 1.1 3.1 7.1 7.8.8-5.8 5.2 1.6 7.7-6.7-4-6.7 4 1.6-7.7L1.1 9l7.8-.8z"/>',
  spark:'<path fill="currentColor" stroke="none" d="M12 0Q13 10 23.5 12 13 14 12 24 11 14 .5 12 11 10 12 0Z"/>',
  path:'<circle cx="12" cy="12" r="9"/><path d="m16.5 7.5-3 6-6 3 3-6z"/>',
  arr:'<path d="M9 5l7 7-7 7"/>',
  down:'<path d="m5 9 7 7 7-7"/>',
  undo:'<path d="M4 5v6h6M4 11a8.5 8.5 0 1 1 3 7"/>',
  export:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  gem:'<path d="m12 1 3.7 7.3L23 12l-7.3 3.7L12 23l-3.7-7.3L1 12l7.3-3.7z" stroke-width="1.15"/><path d="M12 1v22M1 12h22M8.3 8.3l7.4 7.4M8.3 15.7l7.4-7.4" stroke-width="1"/>'
};
const ico=(key,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[key]}</svg>`;
const stars=n=>'<span class="stars" aria-label="'+n+'星">'+ico('star').repeat(n)+'</span>';
const mark=`<svg viewBox="0 0 60 60" class="mark" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="30" cy="30" r="20" stroke-width="1.5"/><circle cx="30" cy="30" r="23" stroke-dasharray="28 8" transform="rotate(12 30 30)" opacity=".6"/><path d="m13 13 34 34M13 47l34-34" opacity=".65"/><ellipse cx="30" cy="30" rx="29" ry="10" transform="rotate(-30 30 30)" stroke-width="1.2"/></g><path d="m30 0 6 23 20 7-20 6-6 24-6-24-20-6 20-7z" fill="currentColor"/><path d="m30 14 3 13 10 3-10 3-3 13-3-13-10-3 10-3z" fill="#4772bb"/><path d="m30 23 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></svg>`;
const stone=`<svg class="stone" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 0 27 13 40 20 27 27 20 40 13 27 0 20 13 13Z" fill="#ffebc2"/><path d="M20 3 26 14 37 20 26 26 20 37 14 26 3 20 14 14Z" fill="#5987de"/><path d="M20 3v17L14 14zM3 20h17l-6 6zm23 6 11-6H20z" fill="#9ff4ff"/><path d="M20 37V20l-6 6zm0-17 6-6 11 6z" fill="#ac73c7"/><path d="M20 10l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#fffbec"/></svg>`;
function sword(id) {
  const w=id==='w1'?0:id==='w2'?1:Number(id.slice(1))%5;
  const accent=['#82e9f7','#eda0c2','#91f3c0','#b9a4ff','#f9a995'][Number(id.slice(-1))%5];
  const blade='fill="#e5f1ff" stroke="#41608a" stroke-width="1.4"';
  const guard='fill="#194268" stroke="#f7d08f" stroke-width="1.8"';
  const head='<path d="M50 3 59 25 55 69 45 69 41 25Z" '+blade+'/><path fill="#83aecf" d="M50 5 57.7 25 54 68H50Z"/><path d="M50 17v47" stroke="'+accent+'" stroke-width="2"/>';
  const hilt='<path d="M47 68h6l1 26-4 3-4-3z" '+guard+'/><path d="m45 90 10-6m-10 0 10-6m-10 0 10-6" stroke="#ffe3aa"/><path d="M27 58 45 64l5-7 5 7 18-6-5 10-11 2-7 8-7-8-11-2z" '+guard+'/><path d="M50 60l5 7-5 6-5-6z" fill="'+accent+'"/>';
  const body=[
    head+hilt,
    '<path d="M27 5 25 95 71 50Z" fill="none" stroke="#e9f5ff"/><path d="m21 2 10 20 24 10 17 18-17 18-24 10-10 20 14-10 5-7 23-11 17-20-17-20-23-11-5-7z" '+guard+'/><path d="m22 9 20 18 24 12-15-18-10-2zM22 91l20-18 24-12-15 18-10 2z" '+blade+'/><path d="M6 50h84" stroke="#ebf7ff" stroke-width="2"/><path d="M96 50 80 44v12zM74 42l6 8-6 8-5-8z" fill="'+accent+'"/>',
    '<path d="M48 29h4v65l-2 4-2-4z" '+guard+'/><path d="M50 1 62 34 50 44 38 34z" '+blade+'/><path d="M50 4v37l10-8z" fill="#76adca"/><path d="m29 25 21 13 21-13-7 16-14 10-14-10z" '+guard+'/><path d="m50 23 5 14-5 9-5-9z" fill="'+accent+'"/><path d="m46 46-3 16-13 5 8-18z" fill="'+accent+'"/>',
    '<g transform="rotate(-40 50 50)"><path d="m15 15 55-5 15 9v65l-56 6-14-7z" '+guard+'/><path d="m17 16 51-5 12 7-51 6z" '+blade+'/><path d="M29 24v65m5-58 45-5v51l-45 5z" fill="none" stroke="#ffe0a1" stroke-width="2"/><path d="M56 29 62 46 77 52 62 58 56 75 50 58 36 52 50 46z" fill="#fbdb90"/><path d="M56 41l5 11-5 11-5-11z" fill="'+accent+'"/></g>',
    '<path d="m50 2 16 11-4 39-12 17-12-17-4-39z" '+blade+'/><path d="M50 4v59l10-12 4-37z" fill="#6193b8"/><path d="m50 18 7 17-7 22-7-22z" '+guard+'/>'+hilt
  ][w];
  return `<svg class="weapon-art" aria-hidden="true" viewBox="0 0 100 100"><g transform="rotate(29 50 50)">${body}</g></svg>`;
}
function art(id) {if(/^t[0123]$/.test(id))return crystal(Number(id[1])*3);
  if(photos.has(id))return '<span class="face customface" style="background-image:url('+photos.get(id)+')"></span>';
  if(!WishEngine.isHero(id))return sword(id);
  if(id==='a')return '<span class="face astra"></span>';
  const k=id==='b'?0:Number(id.slice(1));
  return `<span class="face atlas" style="background-position:${(k%4)*100/3}% ${Math.floor(k/4)*100/3}%"></span>`;
}
