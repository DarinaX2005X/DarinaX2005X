// Run node tools/banner.mjs and node tools/banner.mjs --night with the darina-portfolio repository next to
// this one. The delivered image has no dependencies, scripting or webfonts.
import {readFileSync, writeFileSync} from 'node:fs';
import {lettering} from '../../darina-portfolio/tools/lettering.mjs';
import {portraitRows} from '../../darina-portfolio/tools/portrait.mjs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const site=path=>read('../../darina-portfolio/'+path);
const night=process.argv.includes('--night');
const mode=night?'night':'day';
const layers=key=>site('assets/scene/flight-'+key+'-'+mode+'.svg').replace(/^[^>]+>|<\/svg>\s*$/g,'');
const source=read('outlines.svg');
const paths=[...source.matchAll(/<path fill="(?:#132144|#2546df)" d="M(?:58\.4 204|57\.8 246|81\.1 62\.5)[^"]+"\/>/g)].map(x=>x[0].replace('#2546df','#14224a'));
if(paths.length!==3)throw Error('Profile outlines changed');
const word=lettering(true).replace('class="lettering"','x="43" y="33" width="268" height="94"').replaceAll('href=','xlink:href=');
const plane=site('tools/home.mjs').split('class="plane"')[1].split('</svg>')[0].split('fill="none">')[1];
const art=new Map();
portraitRows.forEach((row,y)=>{
  for(let x=0;x<row.length;){
    const color=row[x];let end=x+1;while(end<row.length&&row[end]===color)end++;
    art.set(color,(art.get(color)||'')+'M'+x+' '+y+'h'+(end-x)+'v1h-'+(end-x)+'z');x=end;
  }
});
const portrait=[...art].map(([col,path])=>'<path fill="#'+col+'" stroke="#'+col+'" stroke-width=".14" d="'+path+'"/>').join('');
const svg=`<svg width="880" height="356" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 880 356" role="img" aria-label="Darina Berentayeva, full-stack developer and AI engineer in Astana, Kazakhstan">
<title>Darina Berentayeva</title>
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#92caff"/><stop offset=".79" stop-color="#ffe2bb"/></linearGradient>
 <linearGradient id="light"><stop stop-color="#e3f3ff"/><stop offset=".36" stop-color="#e5f3ff" stop-opacity=".9"/><stop offset=".62" stop-color="#daedff" stop-opacity="0"/></linearGradient>
 <linearGradient id="shell" x2=".42" y2="1"><stop stop-color="#b5f2ff"/><stop offset=".04" stop-color="#648cff"/><stop offset=".26" stop-color="#4166ff"/><stop offset=".95" stop-color="#2343df"/><stop offset="1" stop-color="#172faf"/></linearGradient>
 <linearGradient id="key" x2="0" y2="1"><stop stop-color="#ffab67"/><stop offset="1" stop-color="#ff5e19"/></linearGradient>
 <clipPath id="edge"><rect width="880" height="356" rx="19"/></clipPath>
 <clipPath id="screen"><rect width="148" height="100" rx="5"/></clipPath>
</defs>
<style>
.letter-edge{fill:#fff9df;stroke:#fff9df}.letter-base{fill:#173298;stroke:#173298}.letter-face{fill:#254eed}
@media(prefers-reduced-motion:no-preference){
 @keyframes wake{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
 @keyframes fly{0%{transform:translate(-320px,90px) rotate(-26deg);opacity:0}60%{transform:translate(10px,-4px) rotate(6deg);opacity:1}100%{transform:none}}
 .float{animation:wake 5s ease-in-out infinite}.plane{animation:fly 1.2s ease-out both}
}
</style>
<g clip-path="url(#edge)">
 <rect width="880" height="356" fill="url(#sky)"/>
 <g transform="translate(3 -3) scale(1.1 .79)" shape-rendering="crispEdges">${layers('high')}</g>
 <rect width="880" height="356" fill="url(#light)"/>
 <g transform="translate(0 182) scale(1.1 .8)" shape-rendering="crispEdges">${layers('city')}</g>
 <g transform="translate(0 309) scale(1.1 .71)" shape-rendering="crispEdges">${layers('low')}</g>
 ${word}
 <g transform="translate(329 41) scale(.72)"><g class="plane">${plane}</g></g>
 <g transform="translate(-9 -29)">${paths[1]}</g>
 <g transform="translate(-9 -27)">${paths[2]}</g>
 <g transform="translate(-8 190)">${source.match(/<g transform="translate\(56 46\)">.*?<\/g>/)[0]}${paths[0]}</g>
 <g class="float">
  <g transform="translate(563 16) rotate(10) skewX(-4)">
   <path d="M238 52Q282 57 272 119" fill="none" stroke="#1a2859" stroke-width="5"/>
   <g transform="translate(249 114) rotate(-9)">
    <path fill="#c53a0d" d="M0 6H7V0H18V6H26V0H39V6H46V24H40V31H33V38H26V45H19V38H12V31H5V24H0Z"/>
    <path fill="#ff6d27" d="M0 4H7V-3H18V4H26V-3H39V4H46V19H40V26H33V33H26V40H19V33H12V26H5V19H0Z"/>
    <path fill="#ffa66e" d="M4 6h6v8H4Z"/>
   </g>
   <rect x="3" y="10" width="237" height="223" rx="26" fill="#132c92"/>
   <rect width="237" height="224" rx="27" fill="url(#shell)" stroke="#457aff" stroke-width="2"/>
   <rect x="12" y="10" width="211" height="151" rx="18" fill="#294080" stroke="#3850bc" stroke-width="3"/>
   <rect x="11" y="8" width="211" height="149" rx="18" fill="#172038" stroke="#36476f" stroke-width="3"/>
   <g transform="translate(22 17) scale(1.28)"><g clip-path="url(#screen)">${portrait}</g></g>
   <rect x="16" y="168" width="43" height="44" rx="10" fill="#121e46"/>
   <rect x="66" y="168" width="43" height="44" rx="10" fill="#121e46"/>
   <rect x="116" y="168" width="70" height="44" rx="10" fill="#121e46"/>
   <rect x="16" y="167" width="41" height="38" rx="9" fill="#fffbec"/>
   <rect x="66" y="167" width="41" height="38" rx="9" fill="#fffbec"/>
   <rect x="116" y="167" width="68" height="38" rx="9" fill="url(#key)"/>
   <path d="M25 186 44 174V198ZM98 186 78 174V198Z" fill="#152141"/>
   <path d="M167 177V187H139M146 177 136 187 146 197" fill="none" stroke="#142144" stroke-width="5"/>
   ${[0,1,2,3].map(i=>[0,1,2].map(j=>'<circle cx="'+(198+8*j)+'" cy="'+(174+i*8)+'" r="2.6" fill="#0c1754"/>').join('')).join('')}
  </g>
 </g>
</g></svg>`;
const output=night?svg.replaceAll('#92caff','#172052').replaceAll('#ffe2bb','#71436e')
 .replaceAll('#e3f3ff','#101631').replaceAll('#e5f3ff','#171d44').replaceAll('#daedff','#161d41')
 .replace('.letter-edge{fill:#fff9df;stroke:#fff9df}', '.letter-edge{fill:#11193a;stroke:#11193a}')
 .replace('.letter-base{fill:#173298;stroke:#173298}', '.letter-base{fill:#b54c23;stroke:#b54c23}')
 .replace('.letter-face{fill:#254eed}', '.letter-face{fill:#ffdc84}')
 .replace('fill="#14224a" d="M58.4','fill="#fff6ef" d="M58.4')
 .replace('fill="#132144" d="M57.8','fill="#f4e9d0" d="M57.8')
 .replace('stroke="#132144" stroke-width="1.9"','stroke="#d9eaff" stroke-width="1.9"')
 .replace('fill="#132144" d="M81.1','fill="#d9eaff" d="M81.1'):svg;
writeFileSync(new URL('../assets/db01/darina-'+mode+'.svg',import.meta.url),output+'\n');
