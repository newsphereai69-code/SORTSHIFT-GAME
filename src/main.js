const $ = (s) => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const response = await fetch(new URL('../assets/factory-sprites.svg', import.meta.url));
if (!response.ok) throw new Error('Factory artwork could not load');
$('#sprite-library').innerHTML = await response.text();
$('#sprite-library').style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
const scene = $('#scene');
const OX=176, OY=110, W=76, H=66;
const dirs=['↑','→','↓','←'];
let tool='inspect', direction=1, running=!matchMedia('(prefers-reduced-motion: reduce)').matches, speed=1, time=4.5, edited=false, sound=false, toastTimer, dragging=false, lastCell='', focusedCell=0;
let tiles = new Map();
const key=(x,y)=>`${x},${y}`;
const original=()=> {
 const map=new Map();
 map.set('1,1',{type:'chute',fixed:true});map.set('2,1',{type:'sorter',dir:1});
 for(let x=3;x<=5;x++)map.set(key(x,1),{type:'belt',dir:1});
 for(let y=2;y<=5;y++)map.set(key(2,y),{type:'belt',dir:2});
 for(let x=2;x<=5;x++)map.set(key(x,6),{type:'belt',dir:1});
 map.set('6,1',{type:'dock-a',fixed:true});map.set('6,6',{type:'dock-b',fixed:true});
 for(let y=3;y<=4;y++)for(let x=3;x<=4;x++)map.set(key(x,y),{type:'compressor',fixed:true});
 return map;
};
const use=(id,x,y,w=76,h=86,extra='')=>`<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;
function backdrop(){
 return `<defs><clipPath id="floor-clip"><rect x="${OX}" y="${OY}" width="608" height="528" rx="3"/></clipPath></defs>
 <ellipse cx="450" cy="340" rx="475" ry="360" fill="url(#light)"/>
 <g opacity=".25" stroke="#7f9687" fill="none"><path d="M40 98H920M40 677H920"/><path d="M112 55v624M848 55v624" stroke-dasharray="3 8"/></g>
 <g filter="url(#floor-shadow)"><rect x="155" y="95" width="651" height="568" rx="9" fill="#213d3b"/><rect x="155" y="80" width="651" height="568" rx="9" fill="#b1b69a" stroke="#445e50" stroke-width="3"/><rect x="163" y="88" width="635" height="552" rx="5" fill="#687e6d"/><rect x="${OX}" y="${OY}" width="608" height="528" fill="#8c9b89"/><rect class="grid-lines" x="${OX}" y="${OY}" width="608" height="528" fill="url(#floorTexture)"/>
 <path d="M165 644H797" stroke="#758b73" stroke-width="5"/><path d="M164 650H798" stroke="#192e2c" stroke-width="3"/>
 <g fill="url(#hazard)"><rect x="177" y="88" width="105" height="8" rx="1"/><rect x="677" y="88" width="105" height="8" rx="1"/><rect x="177" y="633" width="105" height="7" rx="1"/><rect x="677" y="633" width="105" height="7" rx="1"/></g>
 <text x="480" y="101" text-anchor="middle" font-family="Arial" font-size="7.5" letter-spacing="3" fill="#d4d5b5">KEEP THE GOOD THINGS MOVING</text></g>
 <g font-family="Arial" font-size="8" fill="#c9ccb0" opacity=".65">${Array.from({length:8},(_,i)=>`<text x="${OX+i*W+38}" y="73" text-anchor="middle">${String(i+1).padStart(2,'0')}</text><text x="144" y="${OY+i*H+37}" text-anchor="middle">${String.fromCharCode(65+i)}</text>`).join('')}</g>
 <g clip-path="url(#floor-clip)"><path d="M198 122h54m-54 0v40M762 122h-54m54 0v40M198 625h54m-54 0v-40M762 625h-54m54 0v-40" stroke="#d8d7b6" stroke-width="2" fill="none" opacity=".5"/>
 <path d="M392 299h176v148H392z" fill="none" stroke="#d0ba79" stroke-width="3" stroke-dasharray="10 7"/><path d="M399 307h162v132H399z" fill="#526d5b" opacity=".4"/>
 <text x="480" y="468" text-anchor="middle" font-family="Arial" font-size="8" letter-spacing="2.5" fill="#4d6a56">UTILITY ZONE • KEEP CLEAR</text>
 <g fill="#b9c4a4" opacity=".2"><path d="M599 382h91v2h-91zm0 8h91v2h-91zm0 8h91v2h-91z"/><text x="645" y="371" text-anchor="middle" font-family="Arial" font-size="28" font-weight="900">01</text></g>
 <path d="M200 296v143m7-143v143" stroke="#aeba99" opacity=".3" stroke-width="2"/>
 </g>
 <g transform="translate(83 165)"><rect width="42" height="170" rx="7" fill="#203b38"/><rect x="-5" y="-5" width="42" height="162" rx="5" fill="#566f5c" stroke="#78917a"/><rect x="1" y="1" width="30" height="50" rx="2" fill="#70866c"/><path d="M5 8h22m-22 7h22m-22 7h22m-22 7h22m-22 7h22" stroke="#314d3f" stroke-width="2"/><circle cx="16" cy="77" r="12" fill="#bfbd90" stroke="#354c3b" stroke-width="3"/><path d="M16 77l-5-6" stroke="#5b6042" stroke-width="2"/><circle cx="16" cy="77" r="2" fill="#4f674d"/><rect x="3" y="105" width="25" height="30" rx="2" fill="#334d3c"/><path d="M7 111h17m-17 6h17m-17 6h17" stroke="#728b66"/><circle cx="16" cy="145" r="3" fill="#a9cc83"/><path d="M37 29h17v72h-16" fill="none" stroke="#a69462" stroke-width="7"/><text x="16" y="183" text-anchor="middle" font-family="Arial" font-size="6" letter-spacing="1" fill="#90a58e">POWER UNIT</text></g>
 <g transform="translate(821 350)"><rect x="0" y="0" width="48" height="90" rx="6" fill="#263e36"/><rect x="-5" y="-8" width="48" height="90" rx="4" fill="#c19b62" stroke="#745f41" stroke-width="2"/><rect x="1" y="0" width="36" height="22" rx="2" fill="#dfbe81"/><path d="M4 36h30M4 54h30M4 72h30" stroke="#8c754c" stroke-width="2"/><path d="M14 30h11m-11 18h11m-11 18h11" stroke="#e7c991" stroke-width="2"/><circle cx="1" cy="84" r="4" fill="#1a312c"/><circle cx="37" cy="84" r="4" fill="#1a312c"/><path d="M3-11l5-8m7 8v-13m8 13 6-8" stroke="#81977b" stroke-width="4"/></g>
 ${use('pallet',65,510,86,74)}${use('plant',817,528,65,95)}
 <g transform="translate(810 144)"><path d="M6 0h39v59H6z" fill="#233b33"/><path d="M0-5h39v59H0z" fill="#cfbc89" stroke="#7f8060" stroke-width="2"/><rect x="6" y="2" width="27" height="31" rx="1" fill="#e5d3a0"/><path d="M10 8h19m-19 5h19m-19 5h13" stroke="#9b9a70" stroke-width="1.3"/><path d="M10 26l4 4 8-9" stroke="#73916b" fill="none" stroke-width="2"/><rect x="11" y="-9" width="17" height="8" rx="2" fill="#67836b"/><text x="19" y="46" text-anchor="middle" font-family="Arial" font-size="6" fill="#6d7555">SHIFT 01</text></g>
 <g stroke="#1d3631" stroke-width="8" fill="none"><path d="M88 73V41h325"/><path d="M871 618v56H612"/></g><g stroke="#798770" stroke-width="4" fill="none"><path d="M88 73V41h325"/><path d="M871 618v56H612"/></g>
 <g fill="#d3b978"><rect x="267" y="32" width="112" height="10" rx="4"/><rect x="611" y="664" width="112" height="10" rx="4"/></g><g fill="#ffe0a0"><rect x="273" y="39" width="100" height="4" rx="2"/><rect x="617" y="671" width="100" height="4" rx="2"/></g>
 <g font-family="Arial" font-size="8" fill="#94aa96" letter-spacing="1.7"><text x="476" y="695" text-anchor="middle">FLOOR A / PARCEL HANDLING</text><text x="89" y="454" transform="rotate(-90 89 454)">OMNIPARCEL</text></g>`;
}
function belt(x,y,d){
 // Draw rollers in a rotated, slightly foreshortened tile frame.
 const angle=(d-1)*90;
 return `<g transform="translate(${x} ${y})"><g transform="translate(38 33) scale(1 .868) rotate(${angle}) translate(-38 -38)">${use('belt-base',0,4,76,76)}</g></g>`;
}
function draw(){
 let html=backdrop();
 html+='<g id="machinery">';
 for(const [k,t] of tiles){const [x,y]=k.split(',').map(Number), px=OX+x*W,py=OY+y*H;
  if(t.type==='belt'){
 const above=tiles.get(key(x,y-1));
 if(t.dir===1&&above?.type==='belt'&&above.dir===2)html+=`<g transform="translate(${px} ${py})"><path d="M38 -2v15q0 20 20 20h18" fill="none" stroke="#263e3b" stroke-width="54"/><path d="M38 -2v15q0 20 20 20h18" fill="none" stroke="#b3bea0" stroke-width="47"/><path d="M38 -2v15q0 20 20 20h18" fill="none" stroke="#243b36" stroke-width="39"/><path d="M20 5h36m-35 9 35-2m-30 16 30-9m-20 22 25-17m-10 27 16-25m2 25V15" fill="none" stroke="#83947d" stroke-width="4"/><path d="M58 28l6 5-6 5" stroke="#d8d0a2" stroke-width="2" fill="none"/></g>`;
 else html+=belt(px,py,t.dir);
 }
 }
 html+=use('compressor',OX+3*W,OY+3*H-20,152,154);
 for(const [k,t] of tiles){const [x,y]=k.split(',').map(Number), px=OX+x*W,py=OY+y*H;
  if(t.type==='belt'||t.type==='compressor')continue;
  if(t.type==='sorter')html+=`<g transform="translate(${px+38} ${py+33}) rotate(${(t.dir-1)*90}) translate(-38 -43)">${use('sorter',0,0,76,86)}</g>`;
  else html+=use(t.type,px,py-30,76,100);
 }
 html+='</g>';
 html+=`<g font-family="Arial" text-anchor="middle" font-weight="700" font-size="8" letter-spacing="1"><g><rect x="${OX+W-5}" y="${OY+H-52}" width="86" height="17" rx="4" fill="#2b453b"/><text x="${OX+W+38}" y="${OY+H-40}" fill="#e9c68a">MIXED INTAKE</text></g><g><rect x="${OX+6*W-6}" y="${OY+H-52}" width="88" height="17" rx="4" fill="#2b453b"/><text x="${OX+6*W+38}" y="${OY+H-40}" fill="#b6d6b2">CRATES / A</text></g><g><rect x="${OX+6*W-6}" y="${OY+6*H-52}" width="88" height="17" rx="4" fill="#2b453b"/><text x="${OX+6*W+38}" y="${OY+6*H-40}" fill="#efb49a">CYLINDERS / B</text></g></g>`;
 html+='<g id="motion"></g><g id="hover-ghost" pointer-events="none"></g><g id="interactions" role="group" aria-label="Factory tiles. Use arrow keys to navigate and Enter to use the selected tool.">';
 for(let y=0;y<8;y++)for(let x=0;x<8;x++)html+=`<rect class="hit-tile" data-x="${x}" data-y="${y}" x="${OX+x*W+2}" y="${OY+y*H+2}" width="72" height="62" rx="3" role="button" tabindex="${y*8+x===focusedCell?0:-1}" aria-label="Tile ${x+1}, ${y+1}: ${tiles.get(key(x,y))?.type||'empty'}"/>`;
 html+='</g>';scene.innerHTML=html;scene.classList.toggle('is-paused',!running);drawMotion();
}
function atPath(points,dist){
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(dist<=length){const p=dist/length;return[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p];}dist-=length;}
 return points.at(-1);
}
function drawMotion(){
 const layer=$('#motion');if(!layer)return;if(edited){layer.innerHTML='';return;}
 let html='';
 const source=[OX+1.5*W,OY+1.5*H],sort=[OX+2.5*W,OY+1.5*H];
 for(let i=0;i<9;i++){
  const red=i%2===1, age=((time-i*1.6)%15+15)%15;
  const points=red?[source,sort,[sort[0],OY+6.5*H],[OX+6.5*W,OY+6.5*H]]:[source,[OX+6.5*W,source[1]]];
  const length=red?W+5*H+4*W:5*W,dist=age*86;
  if(dist>length)continue;
  const [px,py]=atPath(points,dist),fade=Math.min(1,dist/22,(length-dist)/22);
  html+=use(red?'cylinder':'crate',px-23,py-36,46,46,`opacity="${Math.max(0,fade)}"`);
 }
 // Bright guide marks move with the rollers; only the staged route is animated.
 const phase=(time*20)%26;
 for(const[k,t]of tiles){if(t.type!=='belt')continue;const[x,y]=k.split(',').map(Number),cx=OX+x*W+38,cy=OY+y*H+33;
 html+=`<g opacity=".16" transform="translate(${cx} ${cy}) rotate(${(t.dir-1)*90})"><path d="M${phase-25} -18v6m0 24v6" stroke="#f5d29a" stroke-width="2"/></g>`;
 }
 layer.innerHTML=html;
}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
let audio;
function clickSound(){if(!sound)return;audio??=new AudioContext();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(440,audio.currentTime);osc.frequency.exponentialRampToValueAtTime(220,audio.currentTime+.07);gain.gain.setValueAtTime(.035,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.08);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.09);}
const toolNames={inspect:'Select & inspect',belt:'Conveyor · click or drag',sorter:'Smart sorter · click to place',erase:'Remove a player-built piece'};
function selectTool(value){tool=value;document.querySelectorAll('[data-tool]').forEach(b=>{const selected=b.dataset.tool===tool;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});$('#tool-description').textContent=toolNames[tool];$('#hint').textContent=tool==='inspect'?'Click any machine to learn what it does. Use the toolbar to try a layout.':tool==='erase'?'Click a conveyor or sorter to remove it. Intake, docks and utilities stay fixed.':`Click an empty tile to place a ${tool==='belt'?'conveyor':'sorter'}. Current direction: ${dirs[direction]}. Press R to rotate.`;$('#hover-ghost').innerHTML='';clickSound();}
const details={sorter:['Smart sorter','THE LITTLE DECISION MAKER','Brown crates go straight. Red cylinders take the right-hand exit.','sorter'],belt:['Roller conveyor','A LITTLE FORWARD MOMENTUM','Steel rollers carry cargo one tile at a time. Rotate your next piece to change its direction.','belt-icon'],chute:['Mixed intake','WHERE EVERY JOURNEY BEGINS','The Level 1 manifest alternates brown crates and red cylinders. One intake feeds the whole floor.','chute'],'dock-a':['Delivery Dock A','A HOME FOR BROWN CRATES','This delivery bay accepts brown crates. The Level 1 contract calls for ten correctly routed crates.','dock-a'],'dock-b':['Delivery Dock B','RED CYLINDERS, RIGHT THIS WAY','This delivery bay accepts red cylinders. The Level 1 contract calls for ten correctly routed cylinders.','dock-b'],compressor:['Air compressor','THE HEART OF THE WORKSHOP','A fixed utility occupies four floor tiles. Route your conveyors around this little powerhouse.','compressor'],empty:['Open floor','ROOM FOR A GOOD IDEA','Select Conveyor or Sorter to place a piece here. All 64 tiles stay visible at every screen size.','belt-icon']};
function inspect(x,y){const t=tiles.get(key(x,y)),d=details[t?.type||'empty'];$('#inspect-title').textContent=d[0];$('#inspect-tag').textContent=d[1];$('#inspect-description').textContent=d[2];$('#inspect-icon').innerHTML=`<use href="#${d[3]}"/>`;$('#inspect-routes').innerHTML=t?.type==='sorter'?`<span>□ Straight ${dirs[t.dir]}</span><span>● Divert ${dirs[(t.dir+1)%4]}</span>`:t?.type==='belt'?`<span>Direction ${dirs[t.dir]}</span><span>Tile ${x+1}, ${y+1}</span>`:`<span>${t?.fixed?'Fixed equipment':'Buildable floor'}</span>`;}
function syncTransport(){ $('#play-icon').textContent=running?'Ⅱ':'▶';$('#play-label').textContent=running?'Pause preview':'Play preview';$('#mode-label').textContent=edited?'Layout editing':running?'Preview running':'Preview paused';scene.classList.toggle('is-paused',!running); }
function act(x,y){const k=key(x,y),current=tiles.get(k);if(tool==='inspect'){inspect(x,y);clickSound();return;}if(current?.fixed){toast('Fixed equipment — build your route around it.');return;}
 if(tool==='erase'){if(!current)return;tiles.delete(k);}else{if(current?.type===tool&&current.dir===direction)return;tiles.set(k,{type:tool,dir:direction});}
 const firstEdit=!edited;edited=true;running=false;syncTransport();draw();inspect(x,y);clickSound();if(firstEdit)toast('Layout editing · Reset layout to restore the motion preview.');
}
scene.addEventListener('pointerdown',e=>{const tile=e.target.closest('.hit-tile');if(!tile)return;e.preventDefault();dragging=true;lastCell=key(tile.dataset.x,tile.dataset.y);act(+tile.dataset.x,+tile.dataset.y);});
scene.addEventListener('pointermove',e=>{const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.hit-tile');if(!hit){$('#hover-ghost').innerHTML='';return;}const x=+hit.dataset.x,y=+hit.dataset.y,k=key(x,y);if(dragging&&tool!=='inspect'&&lastCell!==k){lastCell=k;act(x,y);return;}if((tool==='belt'||tool==='sorter')&&!tiles.get(k)?.fixed){$('#hover-ghost').innerHTML=`<g opacity=".55">${tool==='belt'?belt(OX+x*W,OY+y*H,direction):use('sorter',OX+x*W,OY+y*H-10,76,86)}</g>`;}else $('#hover-ghost').innerHTML='';});
scene.addEventListener('pointerleave',()=>{$('#hover-ghost').innerHTML='';});
window.addEventListener('pointerup',()=>{dragging=false;lastCell='';});window.addEventListener('pointercancel',()=>{dragging=false;});window.addEventListener('blur',()=>{dragging=false;});
scene.addEventListener('keydown',e=>{const hit=e.target.closest('.hit-tile');if(!hit)return;let x=+hit.dataset.x,y=+hit.dataset.y;if(e.key==='Enter'){e.preventDefault();act(x,y);scene.querySelector(`[data-x="${x}"][data-y="${y}"]`).focus();}else if(e.key.startsWith('Arrow')){e.preventDefault();if(e.key==='ArrowRight')x=Math.min(7,x+1);if(e.key==='ArrowLeft')x=Math.max(0,x-1);if(e.key==='ArrowDown')y=Math.min(7,y+1);if(e.key==='ArrowUp')y=Math.max(0,y-1);focusedCell=y*8+x;scene.querySelectorAll('.hit-tile').forEach(t=>t.setAttribute('tabindex','-1'));const next=scene.querySelector(`[data-x="${x}"][data-y="${y}"]`);next.setAttribute('tabindex','0');next.focus();}});
function rotate(){direction=(direction+1)%4;$('#direction').textContent=dirs[direction];$('#direction').parentElement.setAttribute('aria-label',`Rotate placement. Current direction ${['north','east','south','west'][direction]}`);selectTool(tool);toast(`Placement direction: ${['North','East','South','West'][direction]} ${dirs[direction]}`);}
function togglePlay(){if(edited){toast('Reset layout first — this preview follows the showcase route.');return;}running=!running;syncTransport();clickSound();}
$('#rotate').onclick=rotate;$('#play').onclick=togglePlay;
$('#speed').onclick=()=>{speed=speed===1?2:1;$('#speed').textContent=`${speed}×`;$('#speed').setAttribute('aria-label',`Preview speed ${speed} times`);clickSound();};
$('#reset').onclick=()=>{tiles=original();edited=false;time=4.5;running=!matchMedia('(prefers-reduced-motion: reduce)').matches;draw();syncTransport();inspect(2,1);toast('Showcase layout restored.');};
$('#grid-toggle').onclick=()=>{const hidden=scene.classList.toggle('grid-hidden');$('#grid-toggle').setAttribute('aria-pressed',String(!hidden));$('#grid-toggle span').textContent=hidden?'Grid off':'Grid on';};
$('#sound').onclick=()=>{sound=!sound;$('#sound').textContent=sound?'♫':'♪';$('#sound').setAttribute('aria-label',sound?'Disable sound':'Enable sound');$('#sound').setAttribute('aria-pressed',String(sound));clickSound();toast(sound?'Interface sounds on':'Interface sounds off');};
const help=$('#help-dialog');$('#help').onclick=()=>help.showModal();$('#close-help').onclick=()=>help.close();$('#got-it').onclick=()=>help.close();
for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>selectTool(b.dataset.tool);
window.addEventListener('keydown',e=>{if(help.open)return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape')selectTool('inspect');if(e.key.toLowerCase()==='r')rotate();if(['1','2','3','4'].includes(e.key))selectTool(['inspect','belt','sorter','erase'][+e.key-1]);if(e.code==='Space'&&e.target===document.body){e.preventDefault();togglePlay();}});
tiles=original();draw();syncTransport();let previous=performance.now();
function frame(now){const dt=Math.min(.05,(now-previous)/1000);previous=now;if(running&&!document.hidden){time+=dt*speed;drawMotion();}requestAnimationFrame(frame);}requestAnimationFrame(frame);


