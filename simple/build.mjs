import {createHash} from 'node:crypto'
import process from 'node:process'
import {execFileSync} from 'node:child_process'
import {cpSync,readFileSync,writeFileSync} from 'node:fs'
import {projects,groups} from './src/content.mjs'
const list=JSON.parse(readFileSync('src/inventory.json'))
const screens=JSON.parse(readFileSync('src/screens.json'))
const webpOnly=process.argv.includes('--webp')
const dir=webpOnly?'dist/webp':'dist'
const pad=i=>String(i).padStart(2,'0')
const cv="https://maxdesigna7x.github.io/Randy_CV.github.io/"
const external=(url,name)=>'<a class="line" target="_blank" rel="noopener noreferrer" href="'+url+'">'+name+' ↗</a>'
const link=(id,name)=>'<a href="#'+id+'">'+name+'</a>'

const chapterIcons={
 bio:'<svg viewBox="0 0 16 16" aria-hidden="true"><ellipse cx="8" cy="8" rx="7" ry="5" transform="rotate(35 8 8)"/><ellipse cx="8" cy="8" rx="3" ry="1.6" transform="rotate(35 8 8)"/></svg>',
 start:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="1.8"/></svg>',
 E:'<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="1.8"/><path d="M5 7l2 1.8L5 10.5M8.5 10.5H11"/></svg>',
 D:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2l1.5 4.3L13.8 8l-4.3 1.5L8 13.8l-1.5-4.3L2.2 8l4.3-1.5z"/></svg>',
 A:'<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.2" y="3" width="11.6" height="10" rx="1.5"/><path d="M2.5 11l3.2-3.2 2.6 2.4 2.2-2 3 2.8"/></svg>',
 B:'<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><polygon points="6.6,5.5 11,8 6.6,10.5"/></svg>',
 C:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2L13.2 5v6L8 13.8 2.8 11V5z"/><path d="M8 8v5.8M8 8L13.2 5M8 8L2.8 5"/></svg>',
 contact:'<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.2" y="3.6" width="11.6" height="8.8" rx="1.5"/><path d="M2.8 4.4L8 8.6l5.2-4.2"/></svg>'
}

const assets=JSON.parse(execFileSync('python3',webpOnly?['prepare-webp.py']:['prepare-levels.py',...process.argv.slice(2)],{encoding:'utf8',stdio:['ignore','pipe','inherit']}))
const portraitUrl='images/Randy.webp?v='+assets['images/Randy'][2]
function progressive(key,alt,classes='',attrs=''){
 const [w,h]=assets[key]
 const source=webpOnly?(key==='images/Randy'&&!alt?`src="${portraitUrl}" fetchpriority="high"`:''):'src="data:image/webp;base64,'+readFileSync('dist/levels/'+key+'-96.webp').toString('base64')+'"'
 return `<span class="progressive ${classes}" data-key="${key}" style="--ratio:${w/h};--original:${w}px" ${attrs}><img ${source} alt="${alt}" draggable="false"></span>`
}

function picture(k,alt){
 if(k==='C02')return progressive('images/C02',alt,'planetPoster')+'<canvas aria-label="Interactive 3D Earth: drag to rotate, right-drag to move sun"></canvas><span class="planetHint" aria-hidden="true">Drag to rotate · Right-drag sun</span>'
 return progressive('images/'+k,alt,'object')
}

const isArch=k=>['A','B'].includes(k[0])
const fxList=['slide-left','depth-focus','slide-right','split-converge','iris-rise','drift-tilt']

function buildScreenMarkup(k,views){
 const imgs=views.map((v,i)=>progressive(v.src.replace(/\.webp$/,''),'','screenImg'+(i===0?' active':''),'data-label="'+v.label+'"')).join('')
 const dots=views.length>1?'<div class="screenDots" role="tablist" aria-label="Preview views">'+views.map((v,i)=>'<button type="button" class="s-dot'+(i===0?' active':'')+'" data-view="'+i+'" aria-label="'+v.label+'"></button>').join('')+'</div>':''
 const guide='<div class="shakeGuide" aria-hidden="true"><div class="shakeAnim"><span class="shakeArc left"></span><img class="shakeCursor" src="cursors/arrow.svg" alt=""><span class="tapGuide"><img src="cursors/hand.svg" alt=""></span><span class="shakeArc right"></span></div></div>'
 return '<div class="screenWrap" data-views="'+views.length+'" aria-hidden="true"><div class="screenFrame">'+imgs+'</div><div class="screenMeta"><span class="screenBadge"><i></i><b class="screenLabel">'+views[0].label+'</b>'+(views.length>1?' <em class="screenCount">1/'+views.length+'</em>':'')+'</span>'+dots+'</div></div>'+guide
}

function buildYt3dMarkup(url,title){
 return '<div class="yt3d-stage"><a class="yt3d-obj" href="'+url+'" target="_blank" rel="noopener noreferrer" aria-label="Watch '+title+' on YouTube"></a></div>'
}

function project(p){
 const {id:k,urls,count,side}=p
 const [title,line,tech,alt]=projects[k]
 const arch=isArch(k),gallery=count>0
 const views=screens[k]||null
 const hasScreen=Boolean(views&&views.length)
 const videoUrl=k!=='C02'?urls.find(u=>/youtu\.?be/.test(u)):null
 const hasVideo=Boolean(videoUrl)
 const heading=k==='D01'?'Thesis / Bio & AI':k==='D02'?'Bio & AI':groups[k[0]]
 const actions=gallery?'<button class="line gallery" data-count="'+count+'">Open gallery <span>('+count+')</span> ↗</button>': k==='D02'?'<button class="line research">Project notes ↗</button>':urls.map((u,i)=>external(u,urls.length>1?'Part '+(i+1):k==='D01'?'Explore the research':k[0]==='C'?'Watch on YouTube':arch?'Watch tour':'View project')).join('')
 const mask=webpOnly?`data-mask="${k}-mask"`:`style="--sil:url(images/${k}-mask.webp)"`
 const clay=gallery?'<div class="clay">'+picture(k+'-clay','')+'</div><div class="divide" '+mask+' aria-hidden="true"><div class="divide-line"></div></div><span class="archHint" aria-hidden="true"><span>Move to compare · Click for gallery</span><span>Drag to compare · Tap for gallery</span></span>':''
 const screen=hasScreen?buildScreenMarkup(k,views):''
 const yt3d=hasVideo?buildYt3dMarkup(videoUrl,title):''
 return '<article id="'+k+'" class="work '+(arch?'D':side)+(clay?' comparison':'')+(hasScreen?' has-screen':'')+(hasVideo?' has-video':'')+'"'+(gallery?' data-count="'+count+'"':'')+'><div class="art">'+picture(k,alt)+clay+screen+yt3d+'</div><div class="copy"><p class="tag">'+heading+'</p><h2 class="'+(title.length>14?'long':title.length>10?'mid':'')+'">'+title+'<em>.</em></h2><p class="caption">'+line+'</p><p class="tech">'+tech+'</p><div class="actions">'+actions+'</div></div></article>'
}

const sections=[{id:'start',group:'start',groupLabel:'At Scale',label:'At Scale',fx:'hero',markup:'<div class="intro"><div class="wordmark"><h1>RANDY</h1><button id="portrait" aria-label="Meet Randy" aria-haspopup="dialog">'+progressive('images/Randy','')+'</button></div><div class="heroArt">'+picture('P00','Red photographic lens with a textured focus ring')+'</div><div class="byline"><h2>Randy S Riverol Arévalo<em>.</em></h2><p>Software, AI & 3D worlds.</p><a href="#software"><i></i>Scroll to explore</a></div></div>'}]
const chapters=[
 {first:'E01',group:'E',id:'software',label:groups.E,title:'Software<br>Vibe-<br>Engineering',alt:'A rubber duck on a red terminal key'},
 {first:'D01',group:'bio',id:'biology',label:'Biology',alt:'Tweezers holding a red blood cell'},
 {first:'D03',group:'D',id:'ai',label:groups.D,title:'AI -<br>Machine<br>Learning',alt:'A black sculpted head with a glowing red layer'},
 {first:'A01',group:'A',id:'archviz',label:'ArchViz',alt:'A scale model of a poolside villa beside a red ruler'},
 {first:'C01',group:'C',id:'gamedev',label:'GameDev',alt:'A red arcade joystick dissolving into cubes'}
]
cpSync('public',dir,{recursive:true,filter:path=>!(webpOnly&&/(youtube-3d\.png|-hq\.webp)$/.test(path)) && !path.endsWith('DM.woff2') && (!path.startsWith('public/images/') || path.endsWith('-mask.webp'))})
function cover(chapter,number){
 const {id,group,label,title,alt}=chapter
 const file='images/'+pad(number)+'-'+id
 return {id,group,label,groupLabel:label,fx:'cover',markup:`${progressive(file,alt)}<h2>${title||label}<em>.</em></h2>`}
}
for(const chapter of chapters)chapter.works=[]
let chapter
let fxIdx=0
for(const p of list){
 const k=p.id
 const next=chapters.find(c=>c.first===k)
 if(next){
  chapter=next
  sections.push(cover(chapter,chapters.indexOf(chapter)+1))
 }
 chapter.works.push(p)
 if(!isArch(k)){
  sections.push({id:k,group:chapter.group,groupLabel:chapter.label,label:projects[k][0],fx:fxList[fxIdx++%fxList.length],markup:project(p)})
 }else if(k.endsWith('01')){
  const collection=list.filter(q=>q.id[0]===k[0])
  const label=groups[k[0]]
  sections.push({id:k,group:k[0],groupLabel:label,label,fx:'arch',markup:'<div class="rail" role="region" aria-label="'+label+'" tabindex="0">'+collection.map(project).join('')+'</div><div class="rail-nav"><button class="rail-arrow prev" aria-label="Previous project"></button><button class="rail-arrow next" aria-label="Next project"></button></div><div class="browse"><a href="#'+(k==='A01'?'B01':'gamedev')+'">Scroll to '+(k==='A01'?'tours':'games')+' ↓</a></div>'})
 }
}
sections.push({id:'contact',group:'contact',groupLabel:'Contact',label:'Contact',fx:'end',markup:'<div class="end"><div class="copy"><p class="tag">Contact</p><h2 class="endName">Randy S Riverol Arévalo<em>.</em></h2><div class="actions"><a class="line" href="mailto:maxdesigna7x@gmail.com">Email ↗</a>'+external('https://github.com/Maxdesigna7x','GitHub')+external(cv,'CV')+'</div><a class="return" href="#start">Back to the lens ↑</a></div><a class="credit" href="earth/CREDITS.txt">Earth maps by Solar System Scope · CC BY 4.0</a></div>'})

const seenGroups=new Set()
const rulerMarkup=sections.map((s,i)=>{
 const isFirst=!seenGroups.has(s.group)
 if(isFirst)seenGroups.add(s.group)
 // Chapter starts show ONLY the icon (no tick line); inner stops show ONLY the centered tick
 const marker=isFirst
  ?'<i class="r-ico" title="'+s.groupLabel+'">'+chapterIcons[s.group]+'</i>'
  :'<b class="r-tick"></b>'
 return '<a href="#'+s.id+'" data-index="'+i+'" data-group="'+s.group+'" class="'+(isFirst?'chapter-start':'')+'" aria-label="'+s.label+'">'+marker+'<span>'+((isFirst&&s.label!==s.groupLabel)?'<em>'+s.groupLabel+'</em> · ':'')+s.label+'</span></a>'
}).join('')

const levelsScript='const imageAssets='+JSON.stringify(assets)+'\n'+readFileSync('src/gallery-images.js','utf8')+readFileSync(webpOnly?'src/webp.js':'src/levels.js','utf8')
const font=readFileSync('public/DM.woff2').toString('base64')
if(webpOnly)cpSync('public/DM.woff2',dir+'/DM.woff2')
const baseCSS=readFileSync('src/site.css','utf8')
const stylesheet=webpOnly?baseCSS.replace('url(youtube-3d.png)','var(--video-icon,none)').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\n +/g,'\n'):baseCSS.replace('url(DM.woff2)','url(data:font/woff2;base64,'+font+')')

const version=data=>createHash('sha256').update(data).digest('hex').slice(0,16)
const siteScript=readFileSync('src/site.js','utf8').replace("script.src='globe.js'",`script.src='globe.js?v=${version(readFileSync('src/globe.js'))}'`)
let html=`<!doctype html>
<html lang="en"${webpOnly?' data-webp-only':''}><head>
<meta charset="utf-8">${webpOnly?'<style>html{background:#000}</style>':''}<meta name="viewport" content="width=device-width,initial-scale=1">
<title>At Scale — Randy S Riverol Arévalo</title><meta name="description" content="Software for Linux, AI research, architecture and interactive worlds by Randy S Riverol Arévalo.">
<link rel="icon" href="favicon.svg">${webpOnly?`<link rel="preload" href="DM.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" as="image" href="${portraitUrl}" fetchpriority="high"><style>${stylesheet}</style><script>${readFileSync('src/intro.js','utf8')}</script>`:`<link rel="stylesheet" href="site.css?v=${version(stylesheet)}">`}
<script defer src="yt3d.js?v=${version(readFileSync('src/yt3d.js'))}"></script><script defer src="site.js?v=${version(siteScript)}"></script><script defer src="levels.js?v=${version(levelsScript)}"></script></head><body>
<header><a class="logo" href="#start" aria-label="Randy S Riverol Arévalo, home">RR</a><nav><button id="menu" aria-haspopup="dialog">Index</button>${external(cv,'CV').replace('CV ↗','CV').replace('class="line"','')}${link('contact','Contact ↗')}</nav></header>
<nav class="ruler" aria-label="Jump or drag to scroll">${rulerMarkup}<div class="ruler-drag-tip" aria-hidden="true"></div></nav>
<main>${sections.map((s,i)=>'<section data-id="'+s.id+'" data-label="'+s.label+'" data-group="'+s.group+'" data-fx="'+s.fx+'" class="'+(s.fx==='cover'?'cover':i===0?'hero':isArch(s.id)?'arch':s.id==='contact'?'last':'single')+'" '+(s.fx==='cover'||['start','contact'].includes(s.id)?'id="'+s.id+'"':'')+'><div class="stage">'+s.markup+'</div></section>').join('')}</main>
<footer><span id="progress">00 / AT SCALE</span><a id="next" href="#software" aria-label="Next project">↓</a></footer>
<dialog id="profile" aria-labelledby="greeting"><button class="close" aria-label="Close portrait">×</button><h2 id="greeting">Hi, I’m Randy<em>.</em></h2>${progressive('images/Randy','Randy taking a selfie')}</dialog>
<dialog id="index"><div class="index-inner"><button class="close" aria-label="Close index">×</button><h2>Choose your scale<em>.</em></h2>${chapters.map(({id,label,works},j)=>'<details data-chapter="'+id+'"><summary>'+pad(j+1)+'　'+label+'</summary><div>'+link(id,'Overview ↓')+works.map(p=>link(p.id,projects[p.id][0]+' ↗')).join('')+'</div></details>').join('')}</div></dialog>
<dialog id="viewer" aria-label="Original gallery"><button class="close" aria-label="Close gallery">×</button><div class="viewer-stage"><div class="viewer-track"><div class="viewer-slide prev"></div><div class="viewer-slide curr"></div><div class="viewer-slide next"></div></div></div><div class="viewer-bar"><div class="viewer-dots" role="tablist" aria-label="Gallery photos"></div></div></dialog>
<dialog id="study"><button class="close" aria-label="Close project notes">×</button><p class="tag">Bio & AI · Research study</p><h2>CRISP U-Net<em>.</em></h2><p>A 1D U-Net with residual blocks and dilated convolutions trained to segment CRISPR loci across whole DNA sequences at single-base resolution — overcoming a 95.7% vs 4.3% class imbalance with balanced overlapping genomic chunks. The project repository is private.</p></dialog>
<div id="custom-cursor" data-mode="default" aria-hidden="true">${['arrow','hand','drag','vdrag'].map(name=>'<img class="cc-'+name+'" src="cursors/'+name+'.svg" alt="">').join('')}</div>
</body></html>`
if(webpOnly){
 // Embed tiny UI cursors once to avoid a network round trip per SVG.
 html=html.replace(/src="(cursors\/\w+\.svg)"/g,(_,path)=>'src="data:image/svg+xml;base64,'+readFileSync('public/'+path).toString('base64')+'"')
 html=html.replaceAll('<script defer','<script fetchpriority="low" defer')
}
writeFileSync(dir+'/index.html',html)
writeFileSync(dir+'/levels.js',levelsScript)
writeFileSync(dir+'/site.js',siteScript)
for(const file of ['globe.js','yt3d.js'])cpSync('src/'+file,dir+'/'+file)
writeFileSync(dir+'/site.css',stylesheet)
const maps=['daymap','nightmap','clouds'].map(k=>'data:image/webp;base64,'+readFileSync('public/earth/'+k+'.webp').toString('base64'))
writeFileSync(dir+'/offline-maps.js','window.localEarth='+JSON.stringify(maps))
console.log(list.length,'works,',sections.length,'vertical sections')
