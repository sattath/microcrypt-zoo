// The Etched Garden uses transparent versions of the poses from the creature cards.
function createGardenCreatures(scene, lizard, reducedMotion) {
    const surfaces = {};
    for (const kind of ['ray', 'mint']) {
        const element = document.createElement('canvas');
        element.width = element.height = 300;
        element.className = 'garden-creature';
        element.dataset.creature = kind;
        element.setAttribute('aria-hidden','true');
        element.hidden = true;
        scene.insertBefore(element, lizard);
        surfaces[kind] = element;
    }
    const assets = {};
    const poses = {ray: 0, mint: 0};
    let enabled = false, selected = null, raf = 0, last = 0, velocity = 0, stepStart = -Infinity;
    let skin, width, height;

    function requestDraw() {
        if (enabled && !raf) { last = 0; raf = requestAnimationFrame(draw); }
    }

    function setup(plate) {
        enabled = !!plate.ray;
        selected = null;
        stepStart = -Infinity;
        cancelAnimationFrame(raf);
        raf = 0;
        skin = null;
        poses.ray = poses.mint = velocity = 0;
        for (const [kind,element] of Object.entries(surfaces)) {
            element.hidden = !enabled;
            if (enabled) place(element,plate[kind]);
        }
        if (!enabled) return;
        if (!assets.rest) {
            for (const [name,file] of Object.entries({rest:'garden-ray-rest', mintRest:'garden-mint-rest', lizard:'garden-chameleon'})) {
                const img = assets[name] = new Image();
                img.onload = () => {
                    if (name === 'lizard' && enabled) prepareCamouflage();
                    requestDraw();
                };
                img.src = 'art/garden/'+file+'.webp';
            }
        }
        requestDraw();
    }

    function prepare(painting,box) {
        if (!enabled || !assets.lizard.naturalWidth) return;
        const [x,y,w,h] = box;
        width = lizard.width = Math.round(w * painting.naturalWidth / W);
        height = lizard.height = Math.round(h * painting.naturalHeight / H);
        skin = document.createElement('canvas');
        skin.width = width; skin.height = height;
        const g = skin.getContext('2d');
        g.drawImage(painting,x*painting.naturalWidth/W,y*painting.naturalHeight/H,width,height,0,0,width,height);
        g.globalAlpha=.105; g.drawImage(assets.lizard,0,0,width,height); g.globalAlpha=1;
        g.globalCompositeOperation='destination-in'; g.drawImage(assets.lizard,0,0,width,height);
        requestDraw();
    }

    function activate(kind) {
        if (!enabled || selected === kind) return;
        selected = kind;
        if(kind==='ray' && !assets.lit){
            const lit=assets.lit=new Image();
            lit.onload=requestDraw;
            lit.onerror=()=>{delete assets.lit;};
            lit.src='art/garden/garden-ray-lit.webp';
        }
        if (kind==='mint' && !assets.mint) {
            const sheet=assets.mint=new Image();
            sheet.onload=requestDraw;
            sheet.onerror=()=>{delete assets.mint;};
            sheet.src='art/garden/garden-mint.webp';
        }
        if (kind === 'chameleon' && performance.now()-stepStart >= 4200) stepStart = performance.now();
        requestDraw();
    }

    const glow = document.createElement('canvas');
    glow.width = glow.height = 300;
    function drawRay() {
        const c = surfaces.ray.getContext('2d');
        if (!assets.rest.naturalWidth) return;
        c.clearRect(0,0,300,300); c.drawImage(assets.rest,0,0,300,300);
        if (!poses.ray || !assets.lit?.naturalWidth) return;
        const g = glow.getContext('2d'), radius = 1+poses.ray*280;
        g.clearRect(0,0,300,300); g.drawImage(assets.lit,0,0,300,300);
        const mask = g.createRadialGradient(144,114,0,144,114,radius);
        mask.addColorStop(0,'white'); mask.addColorStop(.72,'white'); mask.addColorStop(1,'transparent');
        g.globalCompositeOperation='destination-in'; g.fillStyle=mask; g.fillRect(0,0,300,300);
        g.globalCompositeOperation='source-over'; c.drawImage(glow,0,0);
    }

    function drawMint() {
        const c = surfaces.mint.getContext('2d');
        if (!assets.mint?.naturalWidth) {
            if (assets.mintRest.naturalWidth) {
                c.clearRect(0,0,300,300);
                c.drawImage(assets.mintRest,0,0,300,300);
            }
            return;
        }
        const tile = assets.mint.naturalWidth/7;
        const pos=48*poses.mint, first=Math.floor(pos), fraction=pos-first;
        function stamp(i,opacity) {
            c.globalAlpha=opacity;
            c.drawImage(assets.mint,i%7*tile,Math.floor(i/7)*tile,tile,tile,0,0,300,300);
        }
        c.clearRect(0,0,300,300);
        stamp(first,1-fraction);
        if (fraction) { c.globalCompositeOperation='lighter'; stamp(first+1,fraction); }
        c.globalAlpha=1; c.globalCompositeOperation='source-over';
    }

    function drawChameleon(seconds) {
        if (!skin) return;
        const c=lizard.getContext('2d');
        c.clearRect(0,0,width,height);
        const u=Math.min(1,seconds/4.2), phase=Math.sin(Math.PI*u)**2;
        if (phase<.001) { c.drawImage(skin,0,0); return; }
        for (let x=0;x<width;x+=3) {
            const w=Math.min(3,width-x), v=x/width;
            const dx=-.051*width*phase, dy=(-3+2*Math.cos(u*5*Math.PI-v*2))*phase*height/185;
            c.drawImage(skin,x,0,w,height,x+dx,dy,w+.1,height);
            const detail=Math.max(0,1-v/.38,(v-.68)/.32);
            c.globalAlpha=(.45+.10*detail)*phase**.82;
            c.drawImage(assets.lizard,v*assets.lizard.naturalWidth,0,w/width*assets.lizard.naturalWidth,assets.lizard.naturalHeight,x+dx,dy,w+.1,height);
            c.globalAlpha=1;
        }
    }

    function draw(now) {
        raf=0;
        const dt=last ? Math.min(60,now-last) : 16; last=now;
        const rayTarget=Number(selected==='ray'),mintTarget=Number(selected==='mint' && !!assets.mint?.naturalWidth);
        poses.ray=reducedMotion.matches ? rayTarget : Math.max(0,Math.min(1,poses.ray+(rayTarget?1:-1)*dt/800));
        const gap=poses.mint-mintTarget, impulse=velocity+5.8*gap, decay=Math.exp(-5.8*dt/1000);
        poses.mint=mintTarget+(gap+impulse*dt/1000)*decay;
        velocity=(velocity-5.8*impulse*dt/1000)*decay;
        if (reducedMotion.matches || (Math.abs(poses.mint-mintTarget)<.001 && Math.abs(velocity)<.01)) {
            poses.mint=mintTarget;velocity=0;
        }
        poses.mint=Math.min(1,Math.max(0,poses.mint));
        const seconds=reducedMotion.matches ? (selected==='chameleon'?2.1:4.2) : Math.min(4.2,Math.max(0,(now-stepStart)/1000));
        drawMint(); drawRay(); drawChameleon(seconds);
        if (poses.ray!==rayTarget || poses.mint!==mintTarget || (!reducedMotion.matches && seconds<4.2)) raf=requestAnimationFrame(draw);
    }
    return {setup,prepare,activate};
}
