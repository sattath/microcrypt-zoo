// Coordinates refer to an 850 by 566⅔ proof of each illustration.
const plates = {
    orbit: {
        title: 'Orbital garden', numeral: 'I',
        description: 'A menagerie of quantum cryptographic primitives beneath an extraterrestrial arch.',
        alt: 'Gold arches open onto an alien garden under a starry sky. Two moths perch on a branch, and an octopus inhabits the gate.',
        puzzle: [625,256,40.56,31.67], lizard: [188,366,86,58],
        moths: [[85,229,61.1,49.4],[212.2,229,61.1,49.4]],
        octopus: [[726,244,107,67]],
        tags: {octopus:[721,300],chameleon:[231,428]}
    },
    nouveau: {
        title: 'Gilded glass', numeral: 'II',
        description: 'Gold tracery and iris blossoms frame a study of cryptographic primitives in stained glass.',
        alt: 'An Art Nouveau garden in lapis, teal and gold, with two moths above the gate, and an orange octopus.',
        puzzle: [577.78,277.22,73.89,64.44], lizard: [93,270,84,57],
        moths: [[335.6,163.1,80.6,46.4],[501.7,163.1,80.6,46.4]],
        octopus: [[731,281,100,111]],
        tags: {octopus:[741,346],chameleon:[135,330]}
    },
    engraving: {
        title: 'Etched garden', numeral: 'III',
        description: 'An engraved natural-history plate sets the inhabitants among ochre stone and climbing vines.',
        alt: 'A hand-coloured natural-history engraving of paired moths by the arch, a pearl mint on a ledge, a ray in a garden pond and an octopus with a puzzle.',
        puzzle: [586.11,266.11,85.56,91.67], lizard: [112,168,142,71],
        ray: [312,402,188,126], mint: [25,221,177,177],
        moths: [[100.6,61.7,83.3,32.8],[272.2,61.7,83.3,32.8]],
        octopus: [[732,278,103,103]],
        tags: {octopus:[737,377],chameleon:[183,242],ray:[406,529],mint:[114,388]}
    }
};
const animals = {
    ray: ['Quantum lightning','Storm ray','A fork of light crosses the wings. Verification of this bolt reads the same serial number each time: 7C4A.'],
    mint: ['Private quantum coins','Pearl mint','The shell lifts to reveal three identically stamped coins. Genuine quantum coins of one denomination share the same quantum state.'],
    moths: ['EFI','Indistinguishable state pairs','Two efficiently generated quantum states can be statistically far apart even when efficient observers cannot tell them apart.'],
    octopus: ['OWPuzz','One-way puzzles','The sampler can create a puzzle together with its solution. Finding a solution from the puzzle alone is hard.'],
    chameleon: ['PRS','Pseudorandom states','A short secret key generates a quantum state that looks random to an efficient observer. Watch for movement in the garden texture.']
};
const scene = document.querySelector('#scene');
const painting = document.querySelector('#painting');
const canvas = document.querySelector('#motion');
const ctx = canvas.getContext('2d');
const scratch = document.createElement('canvas');
const source = scratch.getContext('2d',{willReadFrequently:true});
const discovery = document.querySelector('#discovery');
const hint = discovery.innerHTML;
const plaque = document.querySelector('#plaque');
const pieces = document.querySelector('#pieces');
const lizard = document.querySelector('#chameleon');
const mask = new Image();
mask.onload = prepareCamouflage;
mask.src = 'zoo-art/chameleon.webp';
const zones = document.querySelector('#inhabitants');
const selector = document.querySelector('#plates');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const puzzleAssembly=createOctopusPuzzle(pieces,reduceMotion);
const gardenCreatures=createGardenCreatures(scene,lizard,reduceMotion);
const W = 850, H = W * 2 / 3;
canvas.width = scratch.width = W;
canvas.height = scratch.height = Math.round(H);
const etchedScales = new Image();
etchedScales.onload = () => { if(active==='moths') drawMothLenses(); };
etchedScales.src = 'zoo-art/efi-etched-scales.webp';
const wingDetails = new Image();
wingDetails.onload = () => { if(active==='moths') drawMothLenses(); };
wingDetails.src = 'zoo-art/efi-wing-details.webp';
let plate, active, frame, delay, ready = false;

function place(element, [x,y,w,h]) {
    element.style.left = x/W*100+'%';
    element.style.top = y/H*100+'%';
    if (w !== undefined) element.style.width = w/W*100+'%';
    if (h !== undefined) element.style.height = h/H*100+'%';
}

function resetAnimal() {
    cancelAnimationFrame(frame);
    clearTimeout(delay);
    ctx.clearRect(0,0,W,canvas.height);
    delete scene.dataset.active;
    active = null;
    gardenCreatures.activate(null);
    puzzleAssembly.engage(false);
    plaque.textContent = '';
    discovery.innerHTML = hint;
}

function showAnimal(kind) {
    if (active === kind) return;
    resetAnimal();
    active = scene.dataset.active = kind;
    gardenCreatures.activate(kind);
    puzzleAssembly.engage(kind==='octopus');
    const [abbr,name,note] = animals[kind];
    const [left,right] = plate.moths;
    const tag = kind==='moths' ? [(left[0]+right[0])/2,left[1]+lensRadius()+6] : plate.tags[kind];
    if(plate===plates.engraving){
        plaque.style.removeProperty('top');
        plaque.style.removeProperty('left');
        const primitiveNames={moths:'EFI pairs',chameleon:name,octopus:name};
        plaque.textContent=primitiveNames[kind] || abbr;
    }else{
        place(plaque,tag);
        plaque.textContent=abbr;
    }
    function explain() {
        const title = document.createElement('strong'), body = document.createElement('p');
        title.textContent = abbr + ' · ' + name;
        body.textContent = note;
        if(kind==='moths'){
            body.textContent += plate.ray
                ? ' Under magnification, the left forewing has broad, rounded scales. The right has narrow, tapered scales.'
                : ' Look through both glasses: the left wing has curling bands of scales, while the right has a square maze.';
        }
        discovery.replaceChildren(title,body);
    }
    if(!discovery.hidden){
        if(kind==='chameleon')delay=setTimeout(explain,reduceMotion.matches ? 0 : 650);
        else explain();
    }
    if(kind==='chameleon' && !plate.ray && !reduceMotion.matches)lizard.classList.add('taking-step');
    if (ready && kind === 'moths') drawMothLenses();
    if (ready && kind==='octopus' && !plate.ray && !reduceMotion.matches) animateAnimal(kind);
}

function lensRadius(){
    const gap = plate.moths[1][0] - plate.moths[0][0];
    return Math.min(plate.ray?36:58,gap*.42,lensCenter(...plate.moths[0])[1]-5);
}

// Both glass centers register to the same tiny patch beside a forewing vein.
function lensCenter(x,y){
    return plate.ray ? [x+(.755-.5)*300/1.8,y+(.46-.5)*118/1.8] : [x,y];
}

function drawMothLenses(){
    const details=plate.ray?etchedScales:wingDetails;
    if(!details.naturalWidth)return;
    ctx.clearRect(0,0,W,canvas.height);
    const radius = lensRadius();
    const tile = details.naturalHeight;
    plate.moths.forEach(([cx,cy],i)=>{
        const [x,y]=lensCenter(cx,cy);
        ctx.save();
        ctx.translate(x,y);
        const outward = i===0 ? -1 : 1;
        ctx.lineCap='round';
        ctx.beginPath();
        ctx.moveTo(outward*radius*.68,radius*.7);
        ctx.lineTo(outward*radius*1.13,radius*1.2);
        ctx.strokeStyle='#42301f';ctx.lineWidth=10;ctx.stroke();
        ctx.strokeStyle='#cda25f';ctx.lineWidth=5;ctx.stroke();
        ctx.save();
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.clip();
        ctx.drawImage(details,i*tile,0,tile,tile,-radius,-radius,2*radius,2*radius);
        ctx.restore();
        ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);
        ctx.lineWidth=6;ctx.strokeStyle='#443424';ctx.stroke();
        ctx.lineWidth=3;ctx.strokeStyle='#edc881';ctx.stroke();
        ctx.restore();
    });
}

// Use the chameleon image only as a mask. Every visible pixel comes from the
// exact garden beneath it, so a stationary animal has no contrasting markings.
function prepareCamouflage(){
    if(plate?.ray && ready){gardenCreatures.prepare(painting,plate.lizard);return;}
    if(!ready || !mask.complete || !mask.naturalWidth)return;
    const [x,y,w,h]=plate.lizard;
    lizard.width=Math.round(w*painting.naturalWidth/W);
    lizard.height=Math.round(h*painting.naturalHeight/H);
    const c=lizard.getContext('2d');
    c.drawImage(painting,x*painting.naturalWidth/W,y*painting.naturalHeight/H,lizard.width,lizard.height,0,0,lizard.width,lizard.height);
    c.globalCompositeOperation='destination-in';
    c.drawImage(mask,0,0,lizard.width,lizard.height);
    c.globalCompositeOperation='source-over';
}

// A smooth local displacement field moves the painted texture itself. Its
// support vanishes at each ellipse boundary, keeping nearby scenery still.
function animateAnimal(kind) {
    const fields = plate[kind];
    const x0 = Math.max(0, Math.floor(Math.min(...fields.map(([x,,r])=>x-r))-1));
    const x1 = Math.min(W, Math.ceil(Math.max(...fields.map(([x,,r])=>x+r))+1));
    const y0 = Math.max(0, Math.floor(Math.min(...fields.map(([,y,,r])=>y-r))-1));
    const y1 = Math.min(canvas.height, Math.ceil(Math.max(...fields.map(([,y,,r])=>y+r))+1));
    const w = x1-x0, h = y1-y0;
    const pixels = source.getImageData(x0,y0,w,h);
    const original = new Uint32Array(pixels.data.buffer);
    const output = ctx.createImageData(w,h), target = new Uint32Array(output.data.buffer);
    const dx = new Float32Array(w*h), dy = new Float32Array(w*h);
    for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++){
        fields.forEach(([cx,cy,rx,ry],index)=>{
            const u=(x+x0-cx)/rx,v=(y+y0-cy)/ry;
            const t=Math.max(0,1-u*u-v*v)**2;
            if(kind==='octopus'){dx[i]+=(v+.4)*t*12;dy[i]-=(u+.5)*t*12;}
        });
    }
    const start = performance.now();
    function draw(now){
        const seconds=(now-start)/1000;
        const amplitude = Math.sin(seconds * 2.6)*Math.min(1,seconds*5);
        for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++){
            const sx=Math.max(0,Math.min(w-1,Math.round(x+dx[i]*amplitude)));
            const sy=Math.max(0,Math.min(h-1,Math.round(y+dy[i]*amplitude)));
            target[i]=sx===x && sy===y ? 0 : original[sy*w+sx];
        }
        ctx.clearRect(0,0,W,canvas.height);
        ctx.putImageData(output,x0,y0);
        frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
}

function addZone(kind,box){
    const button=document.createElement('button');
    button.type='button';button.className='inhabitant';button.dataset.kind=kind;
    button.setAttribute('aria-label', kind==='chameleon'?'Examine the garden closely':'Examine the '+kind);
    place(button,box);
    button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showAnimal(kind)});
    button.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse' && !button.matches(':focus-visible'))resetAnimal()});
    button.addEventListener('focus',()=>showAnimal(kind));
    button.addEventListener('blur',()=>{if(active===kind)resetAnimal()});
    button.addEventListener('click',()=>showAnimal(kind));
    zones.append(button);
    return button;
}

lizard.addEventListener('animationend',()=>lizard.classList.remove('taking-step'));

function choosePlate(key){
    lizard.classList.remove('taking-step');
    resetAnimal();
    ready=false;
    plate=plates[key];
    discovery.hidden=key==='engraving' && discovery.hasAttribute('data-nameplate-only');
    gardenCreatures.setup(plate);
    document.documentElement.dataset.plate=key;
    document.querySelector('#plate-title').textContent=plate.title;
    document.querySelector('#plate-description').textContent=plate.description;
    selector.hidden=!!plate.ray;
    if(!selector.hidden)selector.querySelectorAll('img:not([src])').forEach(img=>{img.src=img.dataset.src;});
    document.querySelector('#plate-index').hidden=!!plate.ray;
    document.querySelector('#plate-index').textContent='Plate '+plate.numeral+' / III';
    painting.alt=plate.alt;
    painting.onload=()=>{
        source.drawImage(painting,0,0,W,canvas.height);
        ready=true;
        prepareCamouflage();
        if(active==='moths') drawMothLenses();
        if(active==='octopus' && !plate.ray && !reduceMotion.matches) animateAnimal(active);
    };
    painting.src='zoo-art/'+key+'.webp';
    pieces.replaceChildren();
    place(pieces,plate.puzzle);
    puzzleAssembly.setup(!!plate.ray);
    for(let i=0;!plate.ray && i<3;i++){
        const piece=document.createElement('img');
        piece.alt='';piece.className='piece';piece.src='zoo-art/'+key+'-puzzle.webp';
        pieces.append(piece);
    }
    place(lizard,plate.lizard);
    zones.replaceChildren();
    if(!plate.ray) plate.octopus.forEach(([x,y,w,h])=>addZone('octopus',[x-w,y-h,2*w,2*h]));
    // One continuous target keeps both lenses open between the two insects.
    const [left,right]=plate.moths;
    const pairBox=[left[0]-left[2],left[1]-left[3],right[0]+right[2]-left[0]+left[2],2*left[3]];
    const pair=addZone('moths',pairBox);
    // Keep the drawn glass and its handle inside the same pointer target as the moths.
    const radius=lensRadius();
    for(const [i,moth] of plate.moths.entries()){
        const [x,y]=lensCenter(...moth);
        const hit=document.createElement('span');
        hit.className='lens-hit';
        hit.setAttribute('aria-hidden','true');
        const outer=radius+4;
        hit.style.left=(x-outer-pairBox[0])/pairBox[2]*100+'%';
        hit.style.top=(y-outer-pairBox[1])/pairBox[3]*100+'%';
        hit.style.width=2*outer/pairBox[2]*100+'%';
        hit.style.height=2*outer/pairBox[3]*100+'%';
        hit.style.setProperty('--handle-direction',i===0?'-1':'1');
        pair.append(hit);
    }
    if(plate.ray){
        addZone('octopus',[526,185,309,197]);
        addZone('ray',plate.ray);
        addZone('mint',plate.mint);
    }
    addZone('chameleon',plate.lizard);
    for(const button of selector.children)button.setAttribute('aria-pressed',String(button.dataset.key===key));
}

for(const [key,{title}] of Object.entries(plates)){
    const button=document.createElement('button'), thumb=document.createElement('img');
    button.type='button';button.dataset.key=key;thumb.dataset.src='zoo-art/'+key+'-thumb.webp';thumb.alt='';
    button.append(thumb,document.createTextNode(title));
    button.addEventListener('click',()=>{
        choosePlate(key);
        const url=new URL(location.href);
        url.searchParams.set('plate',key);
        history.replaceState(null,'',url);
    });
    selector.append(button);
}
document.addEventListener('pointerdown',event=>{if(!event.target.closest('.inhabitant'))resetAnimal()});
document.addEventListener('keydown',event=>{if(event.key==='Escape')resetAnimal()});
const requestedPlate = new URLSearchParams(location.search).get('plate');
choosePlate(Object.hasOwn(plates,requestedPlate) ? requestedPlate : 'engraving');
