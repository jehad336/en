// Alphino, drawn in code so that every part can move. Moods are set with data-mood; see "Fox" in extra.css.
const FOX='<svg viewBox="0 0 220 240" aria-hidden="true"><g class="fox-tail"><path d="M150 196c44 10 66-22 56-62-6-24-26-30-34-14-8 18 4 34-26 44z" fill="#f07a24"/><path d="M206 134c-6-24-26-30-34-14-3 7-3 13-3 19 12-8 26-10 37-5z" fill="#fff3df"/></g>'
+'<g class="fox-body"><path d="M66 224c-10-52 8-92 44-92s54 40 44 92z" fill="#f58a2e"/><path d="M84 224c-6-34 4-62 26-62s32 28 26 62z" fill="#fff3df"/><ellipse cx="84" cy="225" rx="22" ry="11" fill="#5a2c17"/><ellipse cx="136" cy="225" rx="22" ry="11" fill="#5a2c17"/>'
+'<g class="fox-arm fox-arm-a"><path d="M76 156c-16 8-24 24-22 40" stroke="#f07a24" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="54" cy="197" r="11" fill="#5a2c17"/></g><g class="fox-arm fox-arm-b"><path d="M144 156c16 8 24 24 22 40" stroke="#f07a24" stroke-width="20" stroke-linecap="round" fill="none"/><circle cx="166" cy="197" r="11" fill="#5a2c17"/></g>'
+'<path d="M72 142c22 16 54 16 76 0l4 12c-24 18-60 18-84 0z" fill="#0f8f8c"/><path d="M128 156l20 26-20 4-10-26z" fill="#0c7a78"/></g>'
+'<g class="fox-head"><g class="fox-ear fox-ear-a"><path d="M40 74C30 40 34 16 44 12c12-4 34 14 48 36z" fill="#f58a2e"/><path d="M50 60c-6-18-4-32 0-34 6-1 16 8 25 21z" fill="#5a2c17"/></g><g class="fox-ear fox-ear-b"><path d="M180 74c10-34 6-58-4-62-12-4-34 14-48 36z" fill="#f58a2e"/><path d="M170 60c6-18 4-32 0-34-6-1-16 8-25 21z" fill="#5a2c17"/></g>'
+'<path d="M110 36c48 0 82 28 82 62 0 14-12 20-24 30-16 14-34 26-58 26s-42-12-58-26C40 118 28 112 28 98c0-34 34-62 82-62z" fill="#f58a2e"/><path d="M28 98c0-3 0-6 1-9 24-6 50 2 62 22 6 10 12 14 19 14s13-4 19-14c12-20 38-28 62-22 1 3 1 6 1 9 0 14-12 20-24 30-16 14-34 26-58 26s-42-12-58-26C40 118 28 112 28 98z" fill="#fff3df"/>'
+'<circle cx="56" cy="116" r="9" fill="#ffb199"/><circle cx="164" cy="116" r="9" fill="#ffb199"/>'
+'<g class="fox-eyes"><ellipse cx="76" cy="92" rx="10" ry="13" fill="#2b1a3a"/><circle cx="80" cy="87" r="4" fill="#fff"/><ellipse cx="144" cy="92" rx="10" ry="13" fill="#2b1a3a"/><circle cx="148" cy="87" r="4" fill="#fff"/></g><g class="fox-eyes-happy" fill="none" stroke="#2b1a3a" stroke-width="6" stroke-linecap="round"><path d="M64 95c5-12 19-12 24 0"/><path d="M132 95c5-12 19-12 24 0"/></g><g class="fox-brows" fill="none" stroke="#5a2c17" stroke-width="5" stroke-linecap="round"><path d="M64 74l18-7"/><path d="M156 74l-18-7"/></g>'
+'<ellipse cx="110" cy="117" rx="11" ry="8" fill="#2b1a3a"/><path class="fox-smile" d="M94 130c5 9 13 8 16 1 3 7 11 8 16-1" fill="none" stroke="#2b1a3a" stroke-width="5" stroke-linecap="round"/><g class="fox-open"><path d="M94 129h32c0 12-6 19-16 19s-16-7-16-19z" fill="#7d2136"/><path d="M101 143c5-5 13-5 18 0-2 3-5 5-9 5s-7-2-9-5z" fill="#ff8a8a"/></g><ellipse class="fox-small" cx="110" cy="136" rx="6" ry="5" fill="#7d2136"/></g></svg>';
const fox=(mood='idle',cls='')=>'<div class="fox '+cls+'" data-mood="'+mood+'">'+FOX+'</div>';
let moodTimer;
function setMood(mood,ms){clearTimeout(moodTimer);document.querySelectorAll('.fox').forEach(f=>f.dataset.mood=mood);if(ms)moodTimer=setTimeout(()=>setMood('idle'),ms)}

// Interface icons, one stroke weight. Pictures children learn from stay emoji.
const icon=(name)=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+({
 map:'<path d="M5 19c6 0 3-7 8-7s2-7 6-7"/><circle cx="5" cy="19" r="2.2"/><circle cx="19" cy="5" r="2.2"/>',
 play:'<path d="M7 5.5v13l11-6.500z" fill="currentColor"/>',
 game:'<rect x="2.500" y="7" width="19" height="11" rx="5.500"/><path d="M8 10.500v4M6 12.500h4M15.500 11.500v.01M17.500 14v.01"/>',
 sticker:'<path d="M12 3a9 9 0 109 9c-5 0-9-4-9-9z"/><path d="M12 3c3 1 8 6 9 9"/><path d="M8.500 13.500c1 2 3.500 2.500 5 1.500"/>',
 sound:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4 4 0 010 6M18 6.500a8 8 0 010 11"/>',
 mute:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
 next:'<path d="M19 12H5M11 6l-6 6 6 6"/>',prev:'<path d="M5 12h14M13 6l6 6-6 6"/>',
 close:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',
 again:'<path d="M5 12a7 7 0 107-7H8M8 5l3-3M8 5l3 3"/>',pen:'<path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/>',
 print:'<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>',chat:'<path d="M4 20l1.500-4.500a8 8 0 113.200 3.100z"/>',star:'<path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.400 1.200 6.400-5.700-3.200-5.700 3.200 1.200-6.400L2.800 9.500l6.400-.8z" fill="currentColor"/>'}[name])+'</svg>';
const stars=n=>'<span class="stars" role="img" aria-label="'+n+' من 3 نجوم">'+[1,2,3].map(k=>'<i class="'+(k<=n?'on':'')+'">'+icon('star')+'</i>').join('')+'</span>';
