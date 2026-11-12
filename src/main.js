import { campaign } from './campaign';
import { setupCampaignMenu } from './campaign-menu';
import { setupFirstShiftGuide } from './first-shift-guide';
import { loadSave, persist, recordWin, goalResults } from './progression';
import { Shift } from './shift';
import { getNeighborCoord } from './core/types';

const $ = (s) => document.querySelector(s);
const response = await fetch(new URL('../assets/factory-sprites.svg', import.meta.url));
if (!response.ok) throw new Error('Factory artwork could not load');
$('#sprite-library').innerHTML = await response.text();
$('#sprite-library').style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
const scene = $('#scene');
const updateFirstShiftGuide = setupFirstShiftGuide(scene, selectTool);
const compactFloor = matchMedia('(max-width: 600px)');
function fitFloor() {
  scene.setAttribute('viewBox', compactFloor.matches ? '149 60 658 612' : '0 0 960 730');
}
compactFloor.addEventListener('change', fitFloor);
fitFloor();
const OX=176, OY=110, W=76, H=66;
const dirs=['↑','→','↓','←'];
const save = loadSave();
let levelIndex = save.unlocked - 1;
let shift;
let lastPhase = -1;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const effects = [];
const previousPositions = new Map();
const cargoNodes = new Map();
let lastMotionMarkup = '';
const key = (x, y) => `${x},${y}`;
let tiles;
let tool = 'inspect', direction = 1, speed = save.settings.speed, sound = save.settings.sound, toastTimer;
let dragging = false, lastCell = '', focusedCell = 0, selection = [1, 1];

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
 ${levelIndex === 0 ? `<path d="M392 299h176v148H392z" fill="none" stroke="#d0ba79" stroke-width="3" stroke-dasharray="10 7"/><path d="M399 307h162v132H399z" fill="#526d5b" opacity=".4"/>
 <text x="480" y="468" text-anchor="middle" font-family="Arial" font-size="8" letter-spacing="2.5" fill="#4d6a56">UTILITY ZONE • KEEP CLEAR</text>` : ''}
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
    const incoming = [0, 1, 2, 3].filter(dir => {
      const neighbor = getNeighborCoord({ x, y }, (dir + 2) % 4);
      return outputs(tiles.get(key(neighbor.x, neighbor.y))).includes(dir);
    });
    const turn = incoming.find(dir => dir % 2 !== t.dir % 2);
    if (turn !== undefined && !incoming.includes(t.dir)) {
      const mirror = turn === (t.dir + 1) % 4 ? 1 : -1;
      html += `<g transform="translate(${px+38} ${py+33}) scale(1 .868) rotate(${(t.dir-1)*90}) scale(1 ${mirror}) translate(-38 -38) translate(0 5)"><path d="M38 -2v15q0 20 20 20h18" fill="none" stroke="#263e3b" stroke-width="54"/><path d="M38 -2v15q0 20 20 20h18" fill="none" stroke="#b3bea0" stroke-width="47"/><path d="M38 -2v15q0 20 20 20h18" fill="none" stroke="#243b36" stroke-width="39"/><path d="M20 5h36m-35 9 35-2m-30 16 30-9m-20 22 25-17m-10 27 16-25m2 25V15" fill="none" stroke="#83947d" stroke-width="4"/><path d="M58 28l6 5-6 5" stroke="#d8d0a2" stroke-width="2" fill="none"/></g>`;
    } else html += belt(px, py, t.dir);
 }
 }
 if (levelIndex === 0) html+=use('compressor',OX+3*W,OY+3*H-20,152,154);
 for(const [k,t] of tiles){const [x,y]=k.split(',').map(Number), px=OX+x*W,py=OY+y*H;
  if (t.type === 'belt') {
    if (t.padded) html += `<rect x="${px+4}" y="${py+4}" width="68" height="58" rx="7" fill="none" stroke="#efc586" stroke-width="2" stroke-dasharray="5 4"/>`;
    continue;
  }
  if (t.type === 'compressor') {
    if (levelIndex !== 0) html += `<rect x="${px+5}" y="${py+5}" width="66" height="56" rx="5" fill="#657966" stroke="#c5ac77" stroke-dasharray="5 4"/>` + use('pallet',px+6,py+5,64,56);
    continue;
  }
  if (t.type === 'chute') {
    html += use('chute',px,py-30,76,100);
    html += `<text x="${px+60}" y="${py+55}" font-size="16" font-weight="bold" fill="#fff1ad" stroke="#283e38" stroke-width="3" paint-order="stroke">${dirs[t.dir]}</text>`;
    continue;
  }
  if (t.dir !== undefined) html += machine(t.type === 'sorter' ? 'sorter-body' : t.type, px, py, t.dir);
  else html+=use(t.type,px,py-30,76,100);
 }
 html+='</g>';
 for (const [index, feed] of [shift.level.chute, ...(shift.level.extraChutes ?? [])].entries()) {
   html += floorLabel(feed.coord, shift.level.extraChutes ? 'INTAKE ' + (index+1) : 'INTAKE', '#e9c68a');
 }
 for (const [index, dock] of shift.level.docks.entries()) {
   html += floorLabel(dock.coord, 'DOCK ' + 'AB'[index], index ? '#efb49a' : '#b6d6b2');
 }
 html+='<g id="motion"><g id="cargo"></g><g id="motion-effects"></g></g><g id="hover-ghost" pointer-events="none"></g><g id="interactions" role="group" aria-label="Factory tiles. Use arrow keys to navigate and Enter to use the selected tool.">';
 for(let y=0;y<8;y++)for(let x=0;x<8;x++)html+=`<rect class="hit-tile" data-x="${x}" data-y="${y}" x="${OX+x*W+2}" y="${OY+y*H+2}" width="72" height="62" rx="3" role="button" tabindex="${y*8+x===focusedCell?0:-1}" aria-label="Tile ${x+1}, ${y+1}: ${tiles.get(key(x,y))?.type||'empty'}"/>`;
 html+='</g>';scene.innerHTML=html;cargoNodes.clear();lastMotionMarkup='';scene.classList.toggle('is-paused',shift.state !== 'running' || reducedMotion.matches);drawMotion();
}
function floorLabel({x,y}, label, color) {
  const px = OX + x * W + 38, py = OY + y * H - 43;
  return `<g text-anchor="middle" font-family="Arial" font-weight="700" font-size="8" letter-spacing="1"><rect x="${px-34}" y="${py-9}" width="68" height="16" rx="4" fill="#2b453b"/><text x="${px}" y="${py+2}" fill="${color}">${label}</text></g>`;
}

function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
let audio;
function clickSound(){if(!sound)return;audio??=new AudioContext();audio.resume();const osc=audio.createOscillator(),gain=audio.createGain();osc.type='sine';osc.frequency.setValueAtTime(440,audio.currentTime);osc.frequency.exponentialRampToValueAtTime(220,audio.currentTime+.07);gain.gain.setValueAtTime(.035,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.08);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+.09);}

function outputs(tile) {
  if (tile?.type === 'chute') return [tile.dir];
  if (tile?.type === 'sorter') return [tile.dir, (tile.dir + 1) % 4];
  return tile?.dir === undefined ? [] : [tile.dir];
}

function machine(type, x, y, dir) {
  return `<g transform="translate(${x+38} ${y+33}) rotate(${(dir-1)*90}) translate(-38 -43)">${use(type,0,0,76,86)}</g>`;
}

function position(pkg) {
  const { currentCoord: from, targetCoord: to, progress } = pkg;
  return [from.x + (to.x - from.x) * progress, from.y + (to.y - from.y) * progress];
}
function listenToShift() {
 shift.engine.subscribe(({ type, data, package: pkg }) => {
  const coord = data?.dockCoord ?? data?.coord ?? data?.from;
  if (!coord) return;
  const sorter = type === 'PACKAGE_MOVED' && shift.engine.sorters.get(key(coord.x, coord.y));
  if (sorter && sorter.matchesFilter(pkg)) {
    effects.push({ kind: 'divert', coord, start: shift.engine.simulationTime });
  }
  const kind = {
    PACKAGE_DELIVERED: 'accepted', PACKAGE_REJECTED: 'rejected', MACHINE_PROCESSED: 'processed',
  }[type];
  if (kind) effects.push({ kind, coord, start: shift.engine.simulationTime });
  if (data?.reason === 'FRAGILE_TURN') toast('Fragile cargo broke on a bare turn. Pad the corner belt.');
 });
}

function drawMotion() {
  const layer = $('#motion-effects');
  const { engine } = shift;
  const tickTime = engine.simulationTime;
  let html = '';
  const active = [...engine.packages.values()].filter(pkg => pkg.state !== 'DELIVERED' && pkg.state !== 'REJECTED');
  const visible = new Set(active.map(pkg => pkg.id));
  for (const [id, node] of cargoNodes) {
    if (visible.has(id)) continue;
    node.remove();
    cargoNodes.delete(id);
  }
  for (const pkg of active) {
    const [x, y] = position(pkg);
    const [oldX, oldY] = previousPositions.get(pkg.id) ?? [x, y];
    const alpha = shift.interpolation;
    const px = OX + (oldX + (x - oldX) * alpha + .5) * W;
    const py = OY + (oldY + (y - oldY) * alpha + .5) * H;
    const sprite = cargoSprite(pkg.shape, pkg.color);
    let node = cargoNodes.get(pkg.id);
    if (!node) {
      node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      node.innerHTML = use(sprite, -23, -36, 46, 46)
        + (pkg.fragile ? '<path d="M-4 -13l4-5 4 5-4 5z" fill="#fff4b2" stroke="#854c40"/>' : '');
      $('#cargo').append(node);
      cargoNodes.set(pkg.id, node);
    }
    const image = node.firstElementChild;
    if (image.getAttribute('href') !== '#' + sprite) image.setAttribute('href', '#' + sprite);
    const translation = `translate(${px} ${py})`;
    if (node.getAttribute('transform') !== translation) node.setAttribute('transform', translation);
    if (pkg.isBlocked) html += warning(pkg.targetCoord);
  }
  for (const [k, blocked] of engine.chuteBlockedMap) {
    if (blocked) html += warning(engine.grid.parseKey(k));
  }
  for (const unit of engine.machines.values()) {
    if (unit.state === 'WAITING_FOR_OUTPUT') html += warning(unit.coord);
    if (unit.state !== 'PROCESSING') continue;
    const progress = unit.elapsedProcessingTime / unit.processingDuration;
    const x = OX + (unit.coord.x + .5) * W, y = OY + (unit.coord.y + .5) * H;
    const press = reducedMotion.matches ? 3 : 11 * Math.sin(Math.PI * progress);
    html += unit.kind === 'STAMPER'
      ? `<g transform="translate(${x} ${y}) rotate(${(unit.direction-1)*90}) translate(0 ${-16+press})"><path d="M-6-10h12v10H-6z" fill="url(#steel)"/><rect x="-17" width="34" height="8" rx="3" fill="url(#cream)" stroke="#513e2a"/></g>`
      : `<g transform="translate(${x} ${y}) rotate(${(unit.direction-1)*90}) translate(0 -12)" fill="#ef8878" opacity=".8"><circle cx="-10" cy="${press}" r="2"/><circle cy="${press+5}" r="3"/><circle cx="9" cy="${press+2}" r="2"/></g>`;
  }
  if (!reducedMotion.matches && shift.state !== 'planning') {
    for (const pkg of active) {
      if (pkg.state !== 'MOVING') continue;
      const from = pkg.currentCoord;
      const beltTile = tiles.get(key(from.x, from.y));
      if (beltTile?.type !== 'belt') continue;
      const phase = (tickTime * 105) % 26;
      html += `<path transform="translate(${OX+(from.x+.5)*W} ${OY+(from.y+.5)*H}) rotate(${(beltTile.dir-1)*90})" d="M${phase-13} -18v7m0 22v7" stroke="#f5d29a" stroke-width="2" opacity=".55"/>`;
    }
  }
  while (effects.length && tickTime - effects[0].start > .65) effects.shift();
  for (const sorter of engine.sorters.values()) {
    const { x, y } = sorter.coord;
    const latest = effects.findLast(effect => effect.kind === 'divert' && effect.coord.x === x && effect.coord.y === y);
    const age = latest ? tickTime - latest.start : 1;
    const swing = latest && !reducedMotion.matches ? 34 * Math.sin(Math.PI * Math.min(1, age / .48)) : 0;
    const cx = OX + (x + .5) * W, cy = OY + (y + .5) * H;
    html += `<g transform="translate(${cx} ${cy}) rotate(${(sorter.forwardDirection-1)*90}) translate(-38 -43) rotate(${swing} 20 33)"><path d="M21 34l24 19" stroke="#cf9d4c" stroke-width="8" stroke-linecap="round"/><path d="M21 32l24 19" stroke="#f4d889" stroke-width="3" stroke-linecap="round"/></g>`;
  }
  for (const effect of effects) {
    const x = OX + (effect.coord.x + .5) * W, y = OY + (effect.coord.y + .5) * H;
    const age = tickTime - effect.start;
    if (effect.kind !== 'divert') {
      const mark = { accepted: '+1', rejected: '×', processed: '✦' }[effect.kind];
      const color = effect.kind === 'rejected' ? '#ff9984' : '#d5f4ae';
      html += `<text x="${x}" y="${y-33-(reducedMotion.matches ? 0 : age*15)}" opacity="${1-age/.72}" text-anchor="middle" font-size="20" font-weight="bold" fill="${color}" stroke="#213b37" stroke-width="3" paint-order="stroke">${mark}</text>`;
    }
  }
  if (html !== lastMotionMarkup) {
    layer.innerHTML = html;
    lastMotionMarkup = html;
  }
}

function cargoSprite(shape, color) {
  if (shape === 'CYLINDER') return color === 'RED' ? 'cylinder' : 'brown-cylinder';
  return color === 'RED' ? 'red-crate' : 'crate';
}

function cargoName(shape, color) {
  return (color === 'RED' ? 'Red' : 'Brown') + (shape === 'CYLINDER' ? ' cylinders' : ' crates');
}

function warning({x, y}) {
  return `<g transform="translate(${OX+x*W+59} ${OY+y*H+13})"><circle r="8" fill="#833e30" stroke="#ffb484"/><text y="4" text-anchor="middle" font-size="12" font-weight="bold" fill="#fff2cf">!</text></g>`;
}

const toolNames = { inspect:'Select & inspect', belt:'Place a conveyor', sorter:'Place a sorter', sprayer:'Paint cargo red', stamper:'Stamp cargo into cylinders', erase:'Remove a piece' };
const details = {
  chute: ['Mixed intake', 'Scheduled cargo', 'Feeds brown crates and red cylinders into the line.', 'chute'],
  'dock-a': ['Delivery Dock A', 'Brown crates', 'Accepts brown boxes. Other cargo is rejected.', 'dock-a'],
  'dock-b': ['Delivery Dock B', 'Red cylinders', 'Accepts red cylinders. Other cargo is rejected.', 'dock-b'],
  compressor: ['Air compressor', 'Fixed equipment', 'Build around these four tiles.', 'compressor'],
  belt: ['Roller conveyor', 'Transport', 'Carries cargo in the marked direction. Accepts feed from behind and either side.', 'belt-icon'],
  sorter: ['Smart sorter', 'Routing', 'Cargo enters from behind. Matching cargo turns right, and other cargo goes straight.', 'sorter'],
  sprayer: ['Color sprayer', 'Processing', 'Paints cargo red while preserving its shape.', 'sprayer'],
  stamper: ['Hydraulic stamper', 'Processing', 'Shapes cargo into a cylinder while preserving its color.', 'stamper'],
  empty: ['Open floor', 'Buildable tile', 'Select a tool to place a piece here.', 'belt-icon'],
};

function inspect(x, y) {
  selection = [x, y];
  const t = tiles.get(key(x, y));
  let [title, tag, desc, icon] = details[t?.type ?? 'empty'];
  if (t?.type === 'chute') {
    const feed = [shift.level.chute, ...(shift.level.extraChutes ?? [])].find(entry => entry.coord.x === x && entry.coord.y === y);
    desc = [...new Set(feed.schedule.map(item => cargoName(item.shape, item.color)))].join(' and ') + ' enter on schedule.';
    if (shift.level.fragile) desc += ' Cargo is fragile.';
  }
  if (t?.type.startsWith('dock')) {
    const dock = shift.contracts.find(entry => entry.coord.x === x && entry.coord.y === y);
    desc = 'Accepts ' + cargoName(dock.acceptedShape, dock.acceptedColor).toLowerCase() + '. Other cargo is rejected.';
    tag = cargoName(dock.acceptedShape, dock.acceptedColor);
  }
  if (t?.type === 'compressor' && levelIndex !== 0) {
    title = 'Storage pallet'; desc = 'Fixed equipment. Build around this tile.'; icon = 'pallet';
  }
  if (t?.padded) tag = 'Padded conveyor';
  $('#inspect-title').textContent = title;
  $('#inspect-tag').textContent = tag;
  $('#inspect-description').textContent = desc;
  $('#inspect-icon use').setAttribute('href', '#' + icon);
  const routes = [];
  if (t?.type === 'chute') routes.push('Output ' + dirs[t.dir]);
  if (t?.type === 'sorter') routes.push('Inlet ' + dirs[t.dir], 'Straight ' + dirs[t.dir], 'Divert ' + dirs[(t.dir + 1) % 4]);
  if (['belt','sprayer','stamper'].includes(t?.type)) routes.push('Rear / side in', 'Output ' + dirs[t.dir]);
  if (t?.type.startsWith('dock')) routes.push('Any side in');
  $('#inspect-routes').innerHTML = routes.map(route => `<span>${route}</span>`).join('');
  $('#sorter-options').hidden = t?.type !== 'sorter';
  $('#sorter-filter').value = t?.filter ?? 'both';
  $('#sorter-filter').disabled = shift.state !== 'planning';
}

function selectTool(value) {
  if (!['inspect','erase'].includes(value) && !shift.level.tools.includes(value)) return;
  tool = value;
  for (const button of document.querySelectorAll('[data-tool]')) {
    const active = button.dataset.tool === tool;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  $('#tool-description').textContent = toolNames[tool];
  $('#hover-ghost').innerHTML = '';
}

function refreshLayout() {
  tiles = shift.tiles;
  draw();
  inspect(...selection);
  syncControls();
}

function act(x, y) {
  if (tool === 'inspect') { inspect(x, y); return; }
  if (shift.state !== 'planning') { toast('Construction opens between shifts.'); return; }
  if (tiles.get(key(x, y))?.fixed) { toast('Fixed equipment. Choose an open tile.'); return; }
  const piece = tool === 'erase' ? undefined : { type: tool, dir: direction, filter: tool === 'sorter' ? 'both' : undefined, padded: tool === 'belt' && shift.level.fragile && $('#padded').checked };
  if (!shift.edit({ x, y }, piece)) {
    if (tool === 'belt' && shift.belts === shift.beltLimit && tiles.get(key(x,y))?.type !== 'belt') toast('Conveyor rack is full.');
    return;
  }
  selection = [x, y];
  refreshLayout();
  clickSound();
}

function ghost(tile) {
  const layer = $('#hover-ghost');
  if (!tile || tool === 'inspect') { layer.innerHTML = ''; return; }
  const x = +tile.dataset.x, y = +tile.dataset.y;
  const existing = tiles.get(key(x, y));
  const hasBelt = tool !== 'belt' || existing?.type === 'belt' || shift.beltLimit === undefined || shift.belts < shift.beltLimit;
  const valid = hasBelt && shift.state === 'planning' && !existing?.fixed && (tool !== 'erase' || existing);
  const px = OX + x * W, py = OY + y * H;
  const sprite = valid && tool !== 'erase' ? (tool === 'belt' ? belt(px,py,direction) : machine(tool,px,py,direction)) : '';
  layer.innerHTML = `<rect x="${px+2}" y="${py+2}" width="72" height="62" rx="4" fill="${valid ? '#9dd2a435' : '#f08e7435'}" stroke="${valid ? '#ddf5af' : '#ff9a83'}" stroke-width="2"/><g opacity=".65">${sprite}</g>`;
}

scene.addEventListener('pointerdown', event => {
  const tile = event.target.closest('.hit-tile');
  if (!tile || event.button !== 0) return;
  event.preventDefault();
  dragging = true;
  lastCell = key(tile.dataset.x, tile.dataset.y);
  act(+tile.dataset.x, +tile.dataset.y);
});
scene.addEventListener('pointermove', event => {
  const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest('.hit-tile');
  if (hit && dragging && ['belt','erase'].includes(tool)) {
    const next = key(hit.dataset.x, hit.dataset.y);
    if (next !== lastCell) {
      lastCell = next;
      act(+hit.dataset.x, +hit.dataset.y);
      return;
    }
  }
  ghost(hit);
});
scene.addEventListener('pointerleave', () => ghost(null));
for (const event of ['pointerup','pointercancel','blur']) window.addEventListener(event, () => { dragging = false; });
scene.addEventListener('keydown', event => {
  const hit = event.target.closest('.hit-tile');
  if (!hit) return;
  let x = +hit.dataset.x, y = +hit.dataset.y;
  const movement = { ArrowRight: [1,0], ArrowLeft: [-1,0], ArrowDown: [0,1], ArrowUp: [0,-1] }[event.key];
  if (event.key === 'Enter') act(x, y);
  else if (movement) {
    x = Math.max(0, Math.min(7, x + movement[0]));
    y = Math.max(0, Math.min(7, y + movement[1]));
  } else return;
  event.preventDefault();
  focusedCell = y * 8 + x;
  scene.querySelectorAll('.hit-tile').forEach(tile => { tile.tabIndex = -1; });
  const next = scene.querySelector(`[data-x="${x}"][data-y="${y}"]`);
  next.tabIndex = 0;
  next.focus();
  ghost(next);
});

function rotate() {
  direction = (direction + 1) % 4;
  $('#direction').textContent = dirs[direction];
  toast('Placement direction ' + dirs[direction]);
}

function syncControls() {
  const { state } = shift;
  $('#mode-label').textContent = { planning:'Pre-shift planning', running:'Shift live', paused:'Shift paused', won:'Contract fulfilled', lost:'Shift failed' }[state];
  $('#play-label').textContent = { planning:'Clock in', running:'Pause shift', paused:'Resume shift', won:'Retry shift', lost:'Retry shift' }[state];
  $('#play-icon').textContent = state === 'running' ? 'Ⅱ' : '▶';
  $('#undo').disabled = !shift.canUndo;
  $('#redo').disabled = !shift.canRedo;
  $('#reset').disabled = state !== 'planning';
  $('#replan').hidden = state !== 'paused';
  $('#padding-control').hidden = !shift.level.fragile;
  $('#padded').disabled = state !== 'planning';
  $('#belt-budget').hidden = shift.beltLimit === undefined;
  $('#belt-budget').textContent = shift.belts + ' / ' + (shift.beltLimit ?? 0) + ' belts';
  $('#next-shift').hidden = state !== 'won' || levelIndex + 1 >= campaign.length;
  scene.classList.toggle('is-paused', state !== 'running' || reducedMotion.matches);
  inspect(...selection);
  updateFirstShiftGuide(shift, Boolean(save.records.level_01));
}

function refreshContract() {
  const rows = [...document.querySelectorAll('.contract-item')];
  rows.forEach((row, index) => {
    const dock = shift.contracts[index];
    row.hidden = !dock;
    if (!dock) return;
    row.querySelector('h3').firstChild.textContent = cargoName(dock.acceptedShape, dock.acceptedColor) + ' ';
    row.querySelector('use').setAttribute('href', '#' + cargoSprite(dock.acceptedShape, dock.acceptedColor));
  });
  lastPhase = shift.phase;
  inspect(...selection);
}

function writeText(selector, text) {
  const element = $(selector);
  if (element.textContent !== text) element.textContent = text;
}

function refreshCounters() {
  if (lastPhase !== shift.phase) refreshContract();
  if (shift.level.change) {
    const secondsToChange = Math.max(0, Math.ceil(shift.level.change.at - shift.engine.simulationTime - 1e-9));
    const remaining = shift.counts.reduce((total, dock) => total + Math.max(0, dock.target - dock.delivered), 0);
    const summary = remaining ? remaining + ' brown crates due in ' + secondsToChange + ' s' : 'First quota met · Dock changes in ' + secondsToChange + ' s';
    writeText('#contract-phase', shift.phase ? 'Contract 2 of 2 · Paint the late feed red' : summary);
  }
  const seconds = Math.ceil(shift.timeLeft - 1e-9);
  writeText('#shift-time', `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`);
  shift.counts.forEach(({ delivered, target }, index) => {
    const count = '#count-' + index;
    writeText(count, `${delivered} / ${target}`);
    const track = $('#track-' + index);
    const width = Math.min(100, delivered / target * 100) + '%';
    if (track.style.width !== width) track.style.width = width;
  });
  const rejected = shift.rejected;
  writeText('#rejected', 'Rejected: ' + rejected);
  const blocked = [...shift.engine.packages.values()].filter(pkg => pkg.isBlocked).length;
  const waiting = [...shift.engine.machines.values()].filter(unit => unit.state === 'WAITING_FOR_OUTPUT').length;
  const waitingIntakes = [...shift.engine.chutes.entries()].filter(([id]) => shift.engine.chuteBlockedMap.get(id));
  const needsRoute = waitingIntakes.some(([, feed]) => {
    const exit = getNeighborCoord(feed.coord, feed.direction);
    return !tiles.has(key(exit.x, exit.y));
  });
  const floor = blocked + waiting;
  const parts = [];
  if (floor) parts.push(floor + ' on floor waiting');
  if (waitingIntakes.length) parts.push(needsRoute ? 'No route · intake waiting' : 'Intake holding cargo');
  writeText('#line-status', parts.join(' · ') || 'Line clear');
  const unit = shift.engine.machines.get(key(...selection));
  if (unit) writeText('#inspect-tag', { IDLE:'Ready', PROCESSING:'Processing cargo', WAITING_FOR_OUTPUT:'Output blocked' }[unit.state]);
}

function retry() {
  shift.retry();
  $('#shift-result').hidden = true;
  $('#goal-results').hidden = true;
  effects.length = 0;
  previousPositions.clear();
  refreshLayout();
  refreshCounters();
}

function togglePlay() {
  if (shift.state === 'won' || shift.state === 'lost') retry();
  else shift.toggle();
  syncControls();
  clickSound();
}

const help = $('#help-dialog');
$('#help').onclick = () => {
  if (shift.state === 'running') togglePlay();
  help.showModal();
};
$('#close-help').onclick = $('#got-it').onclick = () => help.close();
$('#rotate').onclick = rotate;
$('#play').onclick = togglePlay;
$('#replan').onclick = retry;
$('#undo').onclick = () => { shift.undo(); refreshLayout(); };
$('#redo').onclick = () => { shift.redo(); refreshLayout(); };
$('#reset').onclick = () => { shift.resetLayout(); refreshLayout(); toast('Layout cleared. Undo restores it.'); };
$('#speed').onclick = () => {
  speed = speed === 1 ? 2 : 1;
  $('#speed').textContent = speed + '×';
  save.settings.speed = speed;
  saveProgress();
};
$('#sorter-filter').onchange = event => {
  const [x, y] = selection;
  const piece = tiles.get(key(x, y));
  if (piece?.type === 'sorter') shift.edit({x, y}, { ...piece, filter: event.target.value });
  refreshLayout();
};
$('#grid-toggle').onclick = () => {
  const hidden = scene.classList.toggle('grid-hidden');
  $('#grid-toggle').setAttribute('aria-pressed', String(!hidden));
  $('#grid-toggle span').textContent = hidden ? 'Grid off' : 'Grid on';
  save.settings.grid = !hidden;
  saveProgress();
};
$('#sound').onclick = () => {
  sound = !sound;
  $('#sound').textContent = sound ? '♫' : '♪';
  $('#sound').setAttribute('aria-label', sound ? 'Disable sound' : 'Enable sound');
  $('#sound').setAttribute('aria-pressed', String(sound));
  save.settings.sound = sound;
  saveProgress();
  clickSound();
};
const tools = ['inspect','belt','sorter','erase','sprayer','stamper'];
for (const button of document.querySelectorAll('[data-tool]')) button.onclick = () => selectTool(button.dataset.tool);
window.addEventListener('keydown', event => {
  if (help.open || $('#campaign-dialog').open || event.repeat || event.target.closest('select, input:not([type=checkbox]), textarea')) return;
  const letter = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && !event.altKey && ['z','y'].includes(letter)) {
    event.preventDefault();
    if (letter === 'y' || event.shiftKey) $('#redo').click();
    else $('#undo').click();
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (letter === 'escape') selectTool('inspect');
  if (letter === 'r') rotate();
  if (/^[1-6]$/.test(letter)) selectTool(tools[Number(letter) - 1]);
  if (event.code === 'Space' && event.target === document.body) {
    event.preventDefault();
    togglePlay();
  }
});

function saveProgress() {
  $('#save-status').textContent = persist(save) ? '' : 'Progress could not be saved on this device.';
}

function openLevel(index) {
  if (!Number.isInteger(index) || index < 0 || index >= save.unlocked) return false;
  levelIndex = index;
  shift = new Shift(campaign[index], { ...save.upgrades });
  listenToShift();
  const number = String(index+1).padStart(2, '0');
  $('#level-badge').textContent = 'LEVEL ' + number;
  $('#shift-kicker').textContent = index === 0 ? 'YOUR FIRST SHIFT' : 'CAMPAIGN SHIFT';
  $('#contract-number').textContent = '№ ' + String(index+1).padStart(3,'0');
  $('#help-summary').textContent = shift.level.brief + ' Shift limit: ' + shift.level.shiftDuration + ' seconds.';
  $('#level-title').textContent = shift.level.name;
  $('#title-period').hidden = shift.level.name.endsWith('!');
  $('.level-heading .eyebrow span').textContent = number + ' / THE SORTING FLOOR';
  $('#level-brief').textContent = shift.level.brief;
  $('#challenge-goal').textContent = 'Optional · ' + shift.level.challenge.label;
  $('#contract-phase').hidden = !shift.level.change;
  $('#shift-result').hidden = true;
  $('#goal-results').hidden = true;
  $('#padded').checked = false;
  for (const button of document.querySelectorAll('[data-tool]')) {
    button.hidden = !['inspect','erase'].includes(button.dataset.tool) && !shift.level.tools.includes(button.dataset.tool);
  }
  selection = [shift.level.chute.coord.x, shift.level.chute.coord.y];
  direction = shift.level.chute.direction;
  $('#direction').textContent = dirs[direction];
  focusedCell = 0;
  dragging = false;
  lastPhase = -1;
  effects.length = 0;
  previousPositions.clear();
  tiles = shift.tiles;
  draw();
  selectTool('inspect');
  syncControls();
  refreshCounters();
  return true;
}

function reportResult() {
  const result = $('#shift-result');
  result.hidden = false;
  if (shift.state === 'won') {
    const performance = { time: shift.engine.simulationTime, pieces: shift.pieces, rejected: shift.rejected, padded: shift.paddedBelts };
    const win = recordWin(save, levelIndex, performance);
    const goals = [{name:'Accuracy', passed:shift.rejected === 0, detail:shift.rejected + ' rejected'}, ...goalResults(performance, shift.level.challenge)];
    $('#goal-results').replaceChildren(...goals.map(goal => {
      const row = document.createElement('li');
      row.dataset.passed = String(goal.passed);
      row.textContent = (goal.passed ? 'Met: ' : 'Missed: ') + goal.name + ' · ' + goal.detail;
      return row;
    }));
    $('#goal-results').hidden = false;
    saveProgress();
    result.textContent = '★'.repeat(win.stars) + '☆'.repeat(3-win.stars) + ' · ' + shift.engine.simulationTime.toFixed(2) + ' s · Score ' + win.score + ' · +' + win.payout + ' Bucks' + (win.bestTime ? ' · New best time' : '') + (win.bestScore ? ' · New best score' : '');
    toast('Shift complete. ' + win.stars + ' of 3 stars.');
  } else {
    result.textContent = shift.level.change && shift.phase === 0 ? 'The first contract missed its deadline.' : 'Contract missed. Inspect the line and retry.';
    toast(result.textContent);
  }
}

setupCampaignMenu(save, openLevel, () => {
  if (shift.state === 'running') togglePlay();
}, saveProgress);
$('#next-shift').onclick = () => openLevel(levelIndex + 1);
$('#sound').textContent = sound ? '♫' : '♪';
$('#sound').setAttribute('aria-pressed', String(sound));
$('#sound').setAttribute('aria-label', sound ? 'Disable sound' : 'Enable sound');
$('#speed').textContent = speed + '×';
scene.classList.toggle('grid-hidden', !save.settings.grid);
$('#grid-toggle').setAttribute('aria-pressed', String(save.settings.grid));
$('#grid-toggle span').textContent = save.settings.grid ? 'Grid on' : 'Grid off';
openLevel(levelIndex);
let previous = performance.now();
function frame(now) {
  const dt = (now - previous) / 1000;
  previous = now;
  if (shift.state === 'running' && !document.hidden) {
    shift.advance(dt * speed, () => {
      previousPositions.clear();
      for (const pkg of shift.engine.packages.values()) previousPositions.set(pkg.id, position(pkg));
    });
    drawMotion();
    refreshCounters();
    if (shift.state !== 'running') {
      syncControls();
      reportResult();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.addEventListener('visibilitychange', () => {
  previous = performance.now();
  if (document.hidden && shift.state === 'running') {
    shift.toggle();
    syncControls();
  }
});
reducedMotion.addEventListener('change', () => {
  syncControls();
  drawMotion();
});
