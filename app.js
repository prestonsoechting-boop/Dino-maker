/* ---------------------------------------------------------
   Arthur's Dino Lab
   Incubator -> Nursery (grow) -> Battle Arena / Breeding
--------------------------------------------------------- */

const PALETTE = [
  {name:'Red',    hex:'#e63946'},
  {name:'Orange', hex:'#f77f00'},
  {name:'Yellow', hex:'#fcbf49'},
  {name:'Lime',   hex:'#a7d129'},
  {name:'Green',  hex:'#2a9d8f'},
  {name:'Teal',   hex:'#118ab2'},
  {name:'Blue',   hex:'#3a86ff'},
  {name:'Navy',   hex:'#22223b'},
  {name:'Purple', hex:'#7b2cbf'},
  {name:'Magenta',hex:'#d00070'},
  {name:'Pink',   hex:'#ff9ec7'},
  {name:'Brown',  hex:'#8d5524'},
  {name:'Gray',   hex:'#8d99ae'},
  {name:'White',  hex:'#f4f4f4'},
  {name:'Black',  hex:'#2b2d42'},
  {name:'Mint',   hex:'#57cc99'},
];

const PATTERNS = ['solid', 'stripes', 'dots', 'scales', 'stars', 'zigzag'];

const SPECIES = {
  rex:    {name:'T-Rex',        emoji:'🦖', base:{health:24,power:30,speed:20,defense:12}},
  trike:  {name:'Triceratops',  emoji:'🦕', base:{health:32,power:18,speed:10,defense:26}},
  stego:  {name:'Stegosaurus',  emoji:'🦕', base:{health:26,power:20,speed:12,defense:24}},
  raptor: {name:'Raptor',       emoji:'🦖', base:{health:16,power:22,speed:32,defense:10}},
  bronto: {name:'Brontosaurus', emoji:'🦕', base:{health:36,power:14,speed:8, defense:20}},
  ptera:  {name:'Pterodactyl',  emoji:'🦅', base:{health:14,power:18,speed:34,defense:8}},
};

const STAGE_MULT = {baby:0.3, teen:0.65, adult:1};
const STAT_COLORS = {health:'#ff595e', power:'#ff924c', speed:'#1982c4', defense:'#8ac926'};
const NAME_POOL = ['Rex','Spike','Chompy','Thora','Fern','Ridley','Sunny','Gizmo','Nova','Pebbles','Zuri','Tank','Wisp','Ember','Clover','Boulder','Skye','Fossil'];

const STORAGE_KEY = 'arthur-dino-lab-v1';

let idCounter = 0;
function makeId(prefix){ return `${prefix}-${Date.now().toString(36)}-${idCounter++}`; }
function randInt(min, max){ return Math.floor(Math.random() * (max - min + 1)) + min; }
function randomPick(arr){ return arr[Math.floor(Math.random() * arr.length)]; }

// ---------- state ----------
let state = {
  eggs: [],
  dinos: [],
  battleLog: [],
};

let labSelection = {
  species: 'rex',
  color: PALETTE[0].hex,
  pattern: 'solid',
};

function loadState(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      state = Object.assign({eggs:[], dinos:[], battleLog:[]}, parsed);
    }
  }catch(e){ console.warn('Could not load saved lab', e); }
}
function saveState(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- pattern fills ----------
function contrastColor(hex){
  const c = hex.replace('#','');
  const r = parseInt(c.substr(0,2),16), g = parseInt(c.substr(2,2),16), b = parseInt(c.substr(4,2),16);
  const luminance = (0.299*r + 0.587*g + 0.114*b) / 255;
  return luminance > 0.6 ? '#00000055' : '#ffffff88';
}

function patternDef(id, color, type){
  const fg = contrastColor(color);
  let inner = '';
  let transform = '';
  switch(type){
    case 'stripes':
      inner = `<rect x="0" y="0" width="10" height="20" fill="${fg}"/>`;
      transform = 'rotate(45)';
      break;
    case 'dots':
      inner = `<circle cx="10" cy="10" r="4" fill="${fg}"/>`;
      break;
    case 'scales':
      inner = `<rect x="5" y="5" width="10" height="10" fill="${fg}" transform="rotate(45 10 10)"/>`;
      break;
    case 'stars':
      inner = `<path d="M10 3 L11.8 8 L17 8 L12.8 11.2 L14.4 16.5 L10 13.2 L5.6 16.5 L7.2 11.2 L3 8 L8.2 8 Z" fill="${fg}"/>`;
      break;
    case 'zigzag':
      inner = `<polyline points="0,15 5,5 10,15 15,5 20,15" fill="none" stroke="${fg}" stroke-width="2.5"/>`;
      break;
    default:
      inner = '';
  }
  return `<pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="${transform}">
    <rect width="20" height="20" fill="${color}"/>
    ${inner}
  </pattern>`;
}

function mysteryPatternDef(id){
  const colors = [];
  for(let i=0;i<5;i++) colors.push(randomPick(PALETTE).hex);
  let dots = '';
  const positions = [[10,10],[35,15],[15,35],[38,38],[25,25]];
  positions.forEach((p,i) => {
    dots += `<circle cx="${p[0]}" cy="${p[1]}" r="9" fill="${colors[i % colors.length]}" opacity="0.85"/>`;
  });
  return `<pattern id="${id}" width="48" height="48" patternUnits="userSpaceOnUse">
    <rect width="48" height="48" fill="#3a2e5c"/>
    ${dots}
  </pattern>`;
}

// ---------- dino body rendering ----------
function speciesFeatureMarkup(speciesKey, fillUrl){
  switch(speciesKey){
    case 'trike':
      return `
        <path d="M145,72 Q178,18 213,72 Q182,54 145,72 Z" fill="${fillUrl}"/>
        <path d="M164,72 L169,50 L174,72 Z" fill="${fillUrl}"/>
        <path d="M180,72 L186,48 L191,72 Z" fill="${fillUrl}"/>
        <path d="M194,96 L206,76 L210,99 Z" fill="${fillUrl}"/>
      `;
    case 'stego':
      return [0,1,2,3].map(i => {
        const x = 66 + i*26;
        return `<path d="M${x},122 L${x+13},82 L${x+26},122 Z" fill="${fillUrl}"/>`;
      }).join('');
    case 'rex':
      return `
        <ellipse cx="140" cy="158" rx="9" ry="15" fill="${fillUrl}"/>
        <path d="M197,109 L204,118 L209,107 Z" fill="#fff8ec"/>
      `;
    case 'raptor':
      return `
        <path d="M60,155 Q30,150 20,120 Q40,145 62,168 Z" fill="${fillUrl}"/>
        <path d="M133,218 L145,225 L150,214 Z" fill="#fff8ec"/>
      `;
    case 'ptera':
      return `
        <path d="M62,140 Q10,100 4,55 Q52,108 84,150 Z" fill="${fillUrl}"/>
        <path d="M174,140 Q226,100 232,55 Q184,108 152,150 Z" fill="${fillUrl}"/>
      `;
    default:
      return '';
  }
}

function dinoBodyMarkup(speciesKey, fillUrl){
  const isBronto = speciesKey === 'bronto';
  const isPtera = speciesKey === 'ptera';

  const tail = `<path d="M55,150 Q18,138 8,112 Q35,150 58,168 Z" fill="${fillUrl}"/>`;
  const legs = isPtera
    ? `<rect x="90" y="182" width="14" height="30" rx="7" fill="${fillUrl}"/>
       <rect x="122" y="184" width="14" height="28" rx="7" fill="${fillUrl}"/>`
    : `<rect x="75" y="182" width="22" height="38" rx="10" fill="${fillUrl}"/>
       <rect x="122" y="180" width="22" height="40" rx="10" fill="${fillUrl}"/>`;
  const body = `<ellipse cx="105" cy="150" rx="58" ry="44" fill="${fillUrl}"/>`;

  let neck = '';
  let headCx = 175, headCy = 95, headR = 30;
  let snout = `<ellipse cx="202" cy="102" rx="16" ry="11" fill="${fillUrl}"/>`;

  if(isBronto){
    headCx = 208; headCy = 42; headR = 20;
    neck = `<path d="M118,128 Q158,58 200,42 Q168,72 138,140 Z" fill="${fillUrl}"/>`;
    snout = `<ellipse cx="226" cy="46" rx="11" ry="8" fill="${fillUrl}"/>`;
  }

  const head = `<circle cx="${headCx}" cy="${headCy}" r="${headR}" fill="${fillUrl}"/>`;
  const eye = `<circle cx="${headCx + 10}" cy="${headCy - 8}" r="5" fill="#fff"/>
               <circle cx="${headCx + 11.5}" cy="${headCy - 8}" r="2.6" fill="#1a1a1a"/>`;

  const feature = speciesFeatureMarkup(speciesKey, fillUrl);

  // frill (trike) needs to sit behind the head
  const behindHead = speciesKey === 'trike' ? feature : '';
  const inFrontOfHead = speciesKey === 'trike' ? '' : feature;

  return `
    ${tail}
    ${legs}
    ${body}
    ${behindHead}
    ${neck}
    ${snout}
    ${head}
    ${inFrontOfHead}
    ${eye}
  `;
}

function renderDinoSVGMarkup(speciesKey, colorHex, patternType, stage, uid){
  const patId = `pat-${uid}`;
  const scale = STAGE_MULT[stage] === 1 ? 1 : (stage === 'teen' ? 0.8 : 0.55);
  const defs = patternDef(patId, colorHex, patternType);
  const body = dinoBodyMarkup(speciesKey, `url(#${patId})`);
  return `
    <defs>${defs}</defs>
    <g transform="translate(120,150) scale(${scale}) translate(-120,-150)">
      ${body}
    </g>
  `;
}

function renderEggSVGMarkup(colorHex, patternType, uid, mystery){
  const patId = `pat-${uid}`;
  const defs = mystery ? mysteryPatternDef(patId) : patternDef(patId, colorHex, patternType);
  const eggPath = `<path d="M120,20 C170,20 195,90 195,142 C195,192 160,225 120,225 C80,225 45,192 45,142 C45,90 70,20 120,20 Z" fill="url(#${patId})"/>`;
  const shine = `<ellipse cx="92" cy="72" rx="16" ry="26" fill="#ffffff" opacity="0.22"/>`;
  const question = mystery ? `<text x="120" y="140" font-size="60" text-anchor="middle" fill="#ffffffcc" font-family="Baloo 2, sans-serif" font-weight="800">?</text>` : '';
  return `<defs>${defs}</defs>${eggPath}${shine}${question}`;
}

// ---------- stats ----------
function effectiveStats(dino){
  const base = SPECIES[dino.species].base;
  const mult = STAGE_MULT[dino.stage] ?? 1;
  const lvl = dino.level || 1;
  const bonus = dino.bonus || {health:0,power:0,speed:0,defense:0};
  const out = {};
  ['health','power','speed','defense'].forEach(k => {
    out[k] = Math.round(base[k] * mult) + (bonus[k] || 0) + (dino.stage === 'adult' ? (lvl - 1) * 2 : 0);
  });
  return out;
}

function statBarsMarkup(stats, maxRef){
  maxRef = maxRef || 50;
  return ['health','power','speed','defense'].map(k => {
    const pct = Math.min(100, Math.round((stats[k] / maxRef) * 100));
    return `
      <div class="stat-row"><span>${k}</span><span>${stats[k]}</span></div>
      <div class="stat-bar"><div class="stat-bar-fill" style="width:${pct}%;background:${STAT_COLORS[k]}"></div></div>
    `;
  }).join('');
}

// ---------- render: incubator ----------
function renderEggs(){
  const grid = document.getElementById('eggGrid');
  const empty = document.getElementById('eggEmpty');
  empty.style.display = state.eggs.length ? 'none' : 'block';
  grid.innerHTML = state.eggs.map(egg => {
    const mystery = egg.source === 'breed';
    const label = mystery ? 'Mystery Egg' : `${SPECIES[egg.species].emoji} ${SPECIES[egg.species].name} Egg`;
    return `
      <div class="dino-card egg-card">
        <svg viewBox="0 0 240 240">${renderEggSVGMarkup(egg.color, egg.pattern, egg.id, mystery)}</svg>
        <h3>${label}</h3>
        <button class="action-btn" data-hatch="${egg.id}">🔥 Hatch!</button>
      </div>
    `;
  }).join('');
  grid.querySelectorAll('[data-hatch]').forEach(btn => {
    btn.addEventListener('click', () => hatchEgg(btn.dataset.hatch));
  });
}

function hatchEgg(eggId){
  const idx = state.eggs.findIndex(e => e.id === eggId);
  if(idx === -1) return;
  const egg = state.eggs[idx];
  state.eggs.splice(idx, 1);
  const dino = {
    id: makeId('dino'),
    name: randomPick(NAME_POOL),
    species: egg.species,
    color: egg.color,
    pattern: egg.pattern,
    stage: 'baby',
    growth: 0,
    bonus: {health:0, power:0, speed:0, defense:0},
    level: 1,
    xp: 0,
  };
  state.dinos.push(dino);
  saveState();
  renderEggs();
  renderNursery();
  refreshBreedingAndBattleSelectors();
  switchTab('nursery');
}

// ---------- render: lab ----------
function buildSpeciesGrid(){
  const grid = document.getElementById('speciesGrid');
  grid.innerHTML = Object.keys(SPECIES).map(key => `
    <button class="species-btn ${labSelection.species === key ? 'selected' : ''}" data-species="${key}">
      ${SPECIES[key].emoji} ${SPECIES[key].name}
    </button>
  `).join('');
  grid.querySelectorAll('.species-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      labSelection.species = btn.dataset.species;
      buildSpeciesGrid();
      renderLabPreview();
    });
  });
}

function buildLabColorOptions(){
  const wrap = document.getElementById('labColorOptions');
  wrap.innerHTML = PALETTE.map(c => `
    <div class="color-swatch ${labSelection.color === c.hex ? 'selected' : ''}" style="background:${c.hex}" data-hex="${c.hex}" title="${c.name}"></div>
  `).join('');
  wrap.querySelectorAll('.color-swatch').forEach(el => {
    el.addEventListener('click', () => {
      labSelection.color = el.dataset.hex;
      buildLabColorOptions();
      renderLabPreview();
    });
  });
}

function buildLabPatternOptions(){
  const wrap = document.getElementById('labPatternOptions');
  wrap.innerHTML = PATTERNS.map(p => `
    <button class="pattern-btn ${labSelection.pattern === p ? 'selected' : ''}" data-id="${p}">${p}</button>
  `).join('');
  wrap.querySelectorAll('.pattern-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      labSelection.pattern = btn.dataset.id;
      buildLabPatternOptions();
      renderLabPreview();
    });
  });
}

function renderLabPreview(){
  const defsEl = document.getElementById('labPreviewDefs');
  const groupEl = document.getElementById('labPreviewGroup');
  const patId = 'pat-lab-preview';
  defsEl.innerHTML = patternDef(patId, labSelection.color, labSelection.pattern);
  groupEl.innerHTML = dinoBodyMarkup(labSelection.species, `url(#${patId})`);
}

function createEggFromLab(){
  const egg = {
    id: makeId('egg'),
    source: 'lab',
    species: labSelection.species,
    color: labSelection.color,
    pattern: labSelection.pattern,
  };
  state.eggs.push(egg);
  saveState();
  renderEggs();
  switchTab('incubator');
}

// ---------- render: nursery ----------
function dinoCardMarkup(dino){
  const stats = effectiveStats(dino);
  const stage = dino.stage;
  const speciesInfo = SPECIES[dino.species];
  const uid = dino.id;
  const svg = `<svg viewBox="0 0 240 240">${renderDinoSVGMarkup(dino.species, dino.color, dino.pattern, stage, uid)}</svg>`;

  let progressSection = '';
  if(stage === 'adult'){
    const threshold = dino.level * 50;
    const pct = Math.min(100, Math.round((dino.xp / threshold) * 100));
    progressSection = `
      <div class="stat-row"><span>Level ${dino.level}</span><span>${dino.xp}/${threshold} XP</span></div>
      <div class="growth-bar"><div class="growth-bar-fill" style="width:${pct}%"></div></div>
      <div class="hint" style="font-size:0.78rem;margin:4px 0;">Ready to battle &amp; breed!</div>
    `;
  } else {
    progressSection = `
      <div class="stat-row"><span>Growth</span><span>${dino.growth}/100</span></div>
      <div class="growth-bar"><div class="growth-bar-fill" style="width:${dino.growth}%"></div></div>
      <div class="care-btns">
        <button class="care-btn" data-care="feed" data-id="${uid}">🍖 Feed</button>
        <button class="care-btn" data-care="play" data-id="${uid}">🎾 Play</button>
        <button class="care-btn" data-care="train" data-id="${uid}">💪 Train</button>
      </div>
    `;
  }

  return `
    <div class="dino-card">
      ${svg}
      <input class="name-input" value="${dino.name}" data-rename="${uid}" />
      <div><span class="species-tag">${speciesInfo.emoji} ${speciesInfo.name}</span>
        <span class="stage-badge stage-${stage}">${stage}</span>
      </div>
      ${statBarsMarkup(stats)}
      ${progressSection}
    </div>
  `;
}

function renderNursery(){
  const grid = document.getElementById('dinoGrid');
  const empty = document.getElementById('dinoEmpty');
  empty.style.display = state.dinos.length ? 'none' : 'block';
  grid.innerHTML = state.dinos.map(dinoCardMarkup).join('');

  grid.querySelectorAll('[data-care]').forEach(btn => {
    btn.addEventListener('click', () => careFor(btn.dataset.id, btn.dataset.care));
  });
  grid.querySelectorAll('[data-rename]').forEach(input => {
    input.addEventListener('change', () => {
      const dino = state.dinos.find(d => d.id === input.dataset.rename);
      if(dino){
        dino.name = input.value.trim() || dino.name;
        saveState();
      }
    });
  });
}

function careFor(dinoId, action){
  const dino = state.dinos.find(d => d.id === dinoId);
  if(!dino || dino.stage === 'adult') return;

  if(action === 'feed'){ dino.growth += 15; }
  else if(action === 'play'){ dino.growth += 10; dino.bonus.speed += 1; }
  else if(action === 'train'){ dino.growth += 8; dino.bonus.power += 1; }

  if(dino.growth >= 100){
    dino.growth = 0;
    if(dino.stage === 'baby') dino.stage = 'teen';
    else if(dino.stage === 'teen') dino.stage = 'adult';
  }

  saveState();
  renderNursery();
  refreshBreedingAndBattleSelectors();
}

// ---------- breeding ----------
function adultDinos(){
  return state.dinos.filter(d => d.stage === 'adult');
}

function refreshBreedingAndBattleSelectors(){
  const adults = adultDinos();

  // breeding
  const canBreed = adults.length >= 2;
  document.getElementById('breedEmpty').style.display = canBreed ? 'none' : 'block';
  document.getElementById('breedBtn').disabled = !canBreed;
  const selA = document.getElementById('parentA');
  const selB = document.getElementById('parentB');
  const optionsHtml = adults.map(d => `<option value="${d.id}">${d.name} (${SPECIES[d.species].name})</option>`).join('');
  selA.innerHTML = optionsHtml;
  selB.innerHTML = optionsHtml;
  if(adults.length >= 2) selB.selectedIndex = 1;
  updateBreedPreview();

  // battle
  const canBattle = adults.length >= 1;
  document.getElementById('battleEmpty').style.display = canBattle ? 'none' : 'block';
  document.getElementById('battleBtn').disabled = !canBattle;
  const fighterSel = document.getElementById('fighterSelect');
  const oppSel = document.getElementById('opponentSelect');
  fighterSel.innerHTML = optionsHtml;
  oppSel.innerHTML = optionsHtml;
  if(adults.length >= 2) oppSel.selectedIndex = 1;
  updateBattlePreviews();
}

function miniPreviewMarkup(dino){
  return `<svg viewBox="0 0 240 240">${renderDinoSVGMarkup(dino.species, dino.color, dino.pattern, dino.stage, dino.id + '-mini-' + Math.random().toString(36).slice(2,7))}</svg>`;
}

function updateBreedPreview(){
  const a = state.dinos.find(d => d.id === document.getElementById('parentA').value);
  const b = state.dinos.find(d => d.id === document.getElementById('parentB').value);
  document.getElementById('parentAPreview').innerHTML = a ? miniPreviewMarkup(a) : '';
  document.getElementById('parentBPreview').innerHTML = b ? miniPreviewMarkup(b) : '';
}

function breedDinos(){
  const a = state.dinos.find(d => d.id === document.getElementById('parentA').value);
  const b = state.dinos.find(d => d.id === document.getElementById('parentB').value);
  if(!a || !b || a.id === b.id){
    document.getElementById('breedResult').textContent = 'Pick two different dinosaurs to breed!';
    return;
  }
  const species = Math.random() < 0.5 ? a.species : b.species;
  const color = Math.random() < 0.6 ? randomPick([a.color, b.color]) : randomPick(PALETTE).hex;
  const pattern = Math.random() < 0.6 ? randomPick([a.pattern, b.pattern]) : randomPick(PATTERNS);

  const egg = { id: makeId('egg'), source: 'breed', species, color, pattern };
  state.eggs.push(egg);
  saveState();
  renderEggs();
  document.getElementById('breedResult').textContent = `💞 ${a.name} and ${b.name} made a mystery egg! Check the Incubator.`;
}

// ---------- battle ----------
function generateWildOpponent(playerLevel){
  const speciesKey = randomPick(Object.keys(SPECIES));
  return {
    id: 'wild',
    name: `Wild ${SPECIES[speciesKey].name}`,
    species: speciesKey,
    color: randomPick(PALETTE).hex,
    pattern: randomPick(PATTERNS),
    stage: 'adult',
    bonus: {health:0, power:0, speed:0, defense:0},
    level: Math.max(1, playerLevel + randInt(-1,1)),
    xp: 0,
    isWild: true,
  };
}

function battleScore(dino){
  const s = effectiveStats(dino);
  return s.power*1.1 + s.speed*0.7 + s.defense*0.6 + s.health*0.3 + (dino.level||1)*3 + Math.random()*15;
}

function grantXP(dino, amount){
  dino.xp += amount;
  let threshold = dino.level * 50;
  while(dino.xp >= threshold){
    dino.xp -= threshold;
    dino.level += 1;
    dino.bonus.health += 2;
    dino.bonus.power += 2;
    dino.bonus.speed += 2;
    dino.bonus.defense += 2;
    threshold = dino.level * 50;
  }
}

function updateBattlePreviews(){
  const fighter = state.dinos.find(d => d.id === document.getElementById('fighterSelect').value);
  document.getElementById('fighterPreview').innerHTML = fighter ? miniPreviewMarkup(fighter) : '';

  const mode = document.querySelector('input[name="oppMode"]:checked').value;
  const oppSel = document.getElementById('opponentSelect');
  oppSel.style.display = mode === 'own' ? 'block' : 'none';
  if(mode === 'own'){
    const opp = state.dinos.find(d => d.id === oppSel.value);
    document.getElementById('opponentPreview').innerHTML = opp ? miniPreviewMarkup(opp) : '';
  } else {
    const wild = generateWildOpponent(fighter ? fighter.level : 1);
    document.getElementById('opponentPreview').innerHTML = miniPreviewMarkup(wild);
    document.getElementById('opponentPreview').dataset.cachedWild = JSON.stringify(wild);
  }
}

function runBattle(){
  const fighter = state.dinos.find(d => d.id === document.getElementById('fighterSelect').value);
  if(!fighter) return;

  const mode = document.querySelector('input[name="oppMode"]:checked').value;
  let opponent;
  let isOwnOpponent = false;
  if(mode === 'own'){
    opponent = state.dinos.find(d => d.id === document.getElementById('opponentSelect').value);
    if(!opponent || opponent.id === fighter.id){
      document.getElementById('battleResult').innerHTML = `<p class="breed-result">Pick a different dinosaur to spar with!</p>`;
      return;
    }
    isOwnOpponent = true;
  } else {
    const cached = document.getElementById('opponentPreview').dataset.cachedWild;
    opponent = cached ? JSON.parse(cached) : generateWildOpponent(fighter.level);
  }

  const fighterScore = battleScore(fighter);
  const opponentScore = battleScore(opponent);
  const fighterWins = fighterScore > opponentScore;

  let logLine;
  if(fighterWins){
    grantXP(fighter, 20);
    if(isOwnOpponent) grantXP(opponent, 5);
    logLine = `🏆 ${fighter.name} defeated ${opponent.name}! (+20 XP)`;
  } else {
    grantXP(fighter, 5);
    if(isOwnOpponent) grantXP(opponent, 20);
    logLine = `💥 ${opponent.name} defeated ${fighter.name}. ${fighter.name} still earned +5 XP.`;
  }

  state.battleLog.unshift(logLine);
  state.battleLog = state.battleLog.slice(0, 8);
  saveState();

  const fighterStats = effectiveStats(fighter);
  const opponentStats = effectiveStats(opponent);

  document.getElementById('battleResult').innerHTML = `
    <div class="battle-banner ${fighterWins ? 'win' : ''}">${fighterWins ? '🎉 VICTORY!' : '😵 DEFEAT'}</div>
    <div class="battle-vs">
      <div class="dino-card">
        <svg viewBox="0 0 240 240">${renderDinoSVGMarkup(fighter.species, fighter.color, fighter.pattern, fighter.stage, fighter.id + '-battle-a')}</svg>
        <h3>${fighter.name}</h3>
        ${statBarsMarkup(fighterStats)}
      </div>
      <div class="dino-card">
        <svg viewBox="0 0 240 240">${renderDinoSVGMarkup(opponent.species, opponent.color, opponent.pattern, opponent.stage, (opponent.id||'wild') + '-battle-b')}</svg>
        <h3>${opponent.name}</h3>
        ${statBarsMarkup(opponentStats)}
      </div>
    </div>
  `;
  document.getElementById('battleLog').innerHTML = state.battleLog.map(l => `<div>${l}</div>`).join('');

  renderNursery();
  refreshBreedingAndBattleSelectors();
}

// ---------- tabs ----------
function switchTab(tabName){
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tabName));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === `panel-${tabName}`));
  if(tabName === 'breeding' || tabName === 'battle') refreshBreedingAndBattleSelectors();
}

function initTabs(){
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
}

// ---------- init ----------
function init(){
  loadState();
  initTabs();

  buildSpeciesGrid();
  buildLabColorOptions();
  buildLabPatternOptions();
  renderLabPreview();

  renderEggs();
  renderNursery();
  refreshBreedingAndBattleSelectors();

  document.getElementById('createEggBtn').addEventListener('click', createEggFromLab);
  document.getElementById('breedBtn').addEventListener('click', breedDinos);
  document.getElementById('battleBtn').addEventListener('click', runBattle);

  document.getElementById('parentA').addEventListener('change', updateBreedPreview);
  document.getElementById('parentB').addEventListener('change', updateBreedPreview);
  document.getElementById('fighterSelect').addEventListener('change', updateBattlePreviews);
  document.getElementById('opponentSelect').addEventListener('change', updateBattlePreviews);
  document.querySelectorAll('input[name="oppMode"]').forEach(radio => {
    radio.addEventListener('change', updateBattlePreviews);
  });

  document.getElementById('battleLog').innerHTML = state.battleLog.map(l => `<div>${l}</div>`).join('');
}

document.addEventListener('DOMContentLoaded', init);
