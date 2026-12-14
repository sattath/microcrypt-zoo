// Coordinates are on the 850-wide scene proof. Each trio of fragments is carried
// by a different arm, so the puzzle assembles in overlapping steps.
function createOctopusPuzzle(container, reducedMotion) {
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    const box=[520,198,314,190], scale=2;
    canvas.width=box[2]*scale; canvas.height=box[3]*scale;
    canvas.style.cssText='width:100%;height:100%;display:block';
    ctx.setTransform(scale,0,0,scale,-box[0]*scale,-box[1]*scale);
    const seeds=[[.28,.23],[.52,.18],[.71,.33],[.17,.53],[.48,.47],[.81,.55],[.29,.73],[.53,.83],[.67,.69]];
    const starts=[[586,348,-63],[610,353,64],[680,346,105],[599,323,93],[647,317,-78],[696,354,-50],[562,355,125],[630,359,-96],[661,353,72]];
    const tips=[[601,330,8,-4],[648,318,-5,-5],[675,344,-9,-4]];
    const patches=[];
    const target=[632,316], width=90,height=96;
    const tiles=[];
    const artwork=new Image();
    let started=false,enabled=false,wanted=false,time=0,last=0,frame=0;
    const duration=1.05;
    const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    function targetOf(i){return [target[0]+(seeds[i][0]-.5)*width,target[1]+(seeds[i][1]-.5)*height];}
    function buildTiles(){
        // Partition the actual painted star into nine non-overlapping cells.
        for(const [i,s] of seeds.entries()){
            let poly=[[0,0],[1,0],[1,1],[0,1]];
            for(const b of seeds){
                if(s===b)continue;
                const dist=p=>(p[0]-s[0])**2+(p[1]-s[1])**2-(p[0]-b[0])**2-(p[1]-b[1])**2;
                const clipped=[];
                poly.forEach((a,j)=>{
                    const c=poly[(j+1)%poly.length],da=dist(a),dc=dist(c);
                    if(da<=0)clipped.push(a);
                    if((da<0)!==(dc<0))clipped.push(mix(a,c,da/(da-dc)));
                });
                poly=clipped;
            }
            const tile=document.createElement('canvas');tile.width=artwork.naturalWidth;tile.height=artwork.naturalHeight;
            const g=tile.getContext('2d');g.beginPath();poly.forEach(([x,y],j)=>g[j?'lineTo':'moveTo'](x*tile.width,y*tile.height));g.closePath();g.clip();g.drawImage(artwork,0,0);
            tiles[i]=tile;
        }
        wake();
    }
    // Sample the illustration itself so the moving tips keep their engraved texture.
    function prepareTips(){
        patches.length=0;
        for(const [x,y] of tips){
            const patch=document.createElement('canvas');
            const w=patch.width=104,h=patch.height=88;
            const g=patch.getContext('2d'), ratio=painting.naturalWidth/850;
            g.drawImage(painting,(x-w/4)*ratio,(y-h/4)*ratio,w/2*ratio,h/2*ratio,0,0,w,h);
            const mask=g.createRadialGradient(w/2,h/2,8,w/2,h/2,h/2);
            mask.addColorStop(0,'black');mask.addColorStop(1,'transparent');
            g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,w,h);
            patches.push(patch);
        }
    }
    function draw(){
        ctx.clearRect(...box);
        if(!tiles.length)return;
        if(time>0 && time<duration && painting.complete && painting.naturalWidth){
            if(!patches.length)prepareTips();
            tips.forEach(([x,y,dx,dy],i)=>{
                const amount=Math.sin(Math.PI*smooth((time-i*.065)/.85));
                if(amount>.002)ctx.drawImage(patches[i],x-26+amount*dx,y-22+amount*dy,52,44);
            });
        }
        seeds.forEach((seed,i)=>{
            const progress=smooth((time-(i%3)*.065-Math.floor(i/3)*.028)/.78);
            const p=mix(starts[i],targetOf(i),progress);
            p[1]-=7*Math.sin(Math.PI*progress);
            ctx.save();ctx.translate(...p);ctx.rotate(starts[i][2]*(1-progress)*Math.PI/180);
            ctx.drawImage(tiles[i],-seed[0]*width,-seed[1]*height,width,height);ctx.restore();
        });
        if(time>.97){ctx.globalAlpha=smooth((time-.97)/.08);ctx.drawImage(artwork,target[0]-width/2,target[1]-height/2,width,height);ctx.globalAlpha=1;}
    }
    function tick(now){
        frame=0;if(!enabled)return;
        const dt=last?Math.min(65,now-last)/1000:0;last=now;
        time=reducedMotion.matches?(wanted?duration:0):Math.max(0,Math.min(duration,time+(wanted?dt:-dt*1.8)));
        draw();if(time!==(wanted?duration:0))frame=requestAnimationFrame(tick);
    }
    function wake(){if(enabled&&!frame){last=0;frame=requestAnimationFrame(tick);}}
    return {
        setup(on){
            patches.length=0;enabled=on;wanted=false;time=0;cancelAnimationFrame(frame);frame=0;
            if(!on)return;
            place(container,box);container.replaceChildren(canvas);
            if(!started){started=true;artwork.onload=buildTiles;artwork.src='zoo-art/engraving-puzzle.webp';}
            wake();
        },
        engage(on){if(enabled&&wanted!==on){wanted=on;wake();}}
    };
}
