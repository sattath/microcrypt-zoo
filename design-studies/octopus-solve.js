// The study uses a crop of the same plate and the same painted star as the garden.
(async function () {
    const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
    const play = document.querySelector('button'), slider = document.querySelector('input');
    async function load(url) {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
    }
    const [stage,star,leftArm,rightArm,backArm,upperArm] = await Promise.all([
        load('octopus-stage.webp'),load('../zoo-art/engraving-puzzle.webp'),
        load('octopus-arm-0.webp'),load('octopus-arm-1.webp'),
        load('octopus-arm-2.webp'),load('octopus-arm-3.webp')
    ]);
    const origin=[89,133], size=[245,225], duration=1.5;
    const smooth=t=>(t=Math.min(1,Math.max(0,t)),t*t*t*(t*(t*6-15)+10));
    const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);

    // The eight notches in the painted star define the cuts. Each point is one
    // continuous piece; the straight inner cuts leave an octagonal center.
    const notches=[[214,88],[331,108],[384,211],[353,319],
                   [260,412],[158,380],[82,288],[114,130]];
    const hub=[214,235], major=[462,495];
    const inner=notches.map(point=>mix(hub,point,.36));
    const centerIndex=8;
    function scenePoint(point){
        return point.map((v,k)=>origin[k]+size[k]*v/major[k]);
    }
    const tiles=Array.from({length:9},()=>{
        const tile=document.createElement('canvas');
        tile.width=star.width;tile.height=star.height;
        return tile;
    });
    const paper=tiles[0].cloneNode(),ink=paper.getContext('2d');
    ink.drawImage(star,0,0);
    const pixels=ink.getImageData(0,0,paper.width,paper.height);
    const faces=tiles.map(()=>ink.createImageData(paper.width,paper.height));
    const centers=tiles.map(()=>[0,0,0]);
    const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    for(let y=0;y<paper.height;y++)for(let x=0;x<paper.width;x++){
        const off=4*(x+y*paper.width),alpha=pixels.data[off+3];
        if(!alpha)continue;
        const p=[(x+.5)*major[0]/paper.width,(y+.5)*major[1]/paper.height];
        const i=notches.findIndex((a,j)=>cross(hub,a,p)>=0 && cross(hub,notches[(j+1)%8],p)<=0);
        const id=i<0||cross(inner[i],inner[(i+1)%8],p)>=0?centerIndex:i;
        faces[id].data.set(pixels.data.subarray(off,off+4),off);
        centers[id][0]+=p[0]*alpha;centers[id][1]+=p[1]*alpha;centers[id][2]+=alpha;
    }
    const grips=centers.map(([x,y,total])=>scenePoint([x/total,y/total]));
    // Give the reverse of each block a planar cut, a narrow bevel and a visible
    // thickness. The face texture comes from the same engraved gold as the star.
    const backs=tiles.map((tile,i)=>{
        tile.getContext('2d').putImageData(faces[i],0,0);
        const outline=[];
        for(let y=0;y<tile.height;y++){
            let first=tile.width,last=-1;
            for(let x=0;x<tile.width;x++)if(faces[i].data[4*(y*tile.width+x)+3]>128){
                first=Math.min(first,x);last=x;
            }
            if(last>=0)outline.push([first,y],[last,y]);
        }
        outline.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        function hull(points){
            const rim=[];
            for(const point of points){
                while(rim.length>1 && cross(rim.at(-2),rim.at(-1),point)<=0)rim.pop();
                rim.push(point);
            }
            rim.pop();return rim;
        }
        const corners=hull(outline).concat(hull(outline.reverse()));
        const sides=i===centerIndex?8:4;
        while(corners.length>sides){
            const area=corners.map((p,j)=>Math.abs(cross(corners.at(j-1),p,corners[(j+1)%corners.length])));
            corners.splice(area.indexOf(Math.min(...area)),1);
        }
        const back=tile.cloneNode();back.width*=3;back.height*=3;
        const g=back.getContext('2d');g.scale(3,3);g.lineJoin='round';
        function polygon(points,fill,stroke,width){
            g.beginPath();points.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
            if(fill){g.fillStyle=fill;g.fill();}
            if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke();}
        }
        const lower=corners.map(([x,y])=>[x+1.7,y+4]);
        polygon(lower,'#72451d','#412918',1.4);
        for(let j=0;j<corners.length;j++){
            const k=(j+1)%corners.length;
            polygon([corners[j],corners[k],lower[k],lower[j]],j%2?'#795022':'#a67135','#4d301a',.6);
        }
        g.save();polygon(corners,'#d5a25b');g.clip();
        // Sample one continuous region of intact grain for each tile.
        const minX=Math.min(...corners.map(p=>p[0])),minY=Math.min(...corners.map(p=>p[1]));
        const w=Math.max(...corners.map(p=>p[0]))-minX,h=Math.max(...corners.map(p=>p[1]))-minY;
        g.drawImage(star,51+i%3,45+i%4,14,23,minX,minY,w,h);
        const patina=g.createLinearGradient(minX,minY,minX+w,minY+h);
        patina.addColorStop(0,'rgba(255,227,151,.17)');patina.addColorStop(1,'rgba(105,60,21,.35)');
        g.fillStyle=patina;g.fillRect(minX,minY,w,h);g.restore();
        polygon(corners,null,'#56351c',1.25);
        g.beginPath();g.moveTo(...corners[0]);g.lineTo(...corners[1]);g.strokeStyle='#ffdf96';g.lineWidth=.65;g.stroke();
        return back;
    });
    const moves=[
        {pair:[6,7],rest:[107,258],pickup:[107,250],join:7,angle:-32,leafAngle:-28,lift:4,start:.08,span:.57},
        {pair:[0,1],rest:[251,178],pickup:[250,169],join:1,angle:20,leafAngle:25,lift:8,start:.18,span:.60},
        {pair:[5,4],rest:[155,294],pickup:[137,325],join:5,angle:-12,leafAngle:22,lift:9,start:.31,span:.64},
        {pair:[3,2],rest:[286,313],pickup:[281,324],join:3,angle:26,leafAngle:-27,lift:3,start:.49,span:.65}
    ];

    // Bend only the isolated inked arm. Project into its lengthwise coordinate,
    // then invert that single monotonic bend to sample the original cutout.
    function makeArm(image,box,root,grip){
        const layer=document.createElement('canvas');layer.width=image.width;layer.height=image.height;
        const input=layer.getContext('2d');input.drawImage(image,0,0);
        const rgba=input.getImageData(0,0,image.width,image.height).data;
        const surface=document.createElement('canvas');surface.width=image.width+112;surface.height=image.height+96;
        const paint=surface.getContext('2d'),buffer=paint.createImageData(surface.width,surface.height);
        const [bx,by]=box,ox=bx-56,oy=by-48;
        const length=Math.hypot(grip[0]-root[0],grip[1]-root[1]);
        const ux=(grip[0]-root[0])/length,uy=(grip[1]-root[1])/length;
        const weights=new Float32Array(640);
        return function draw(tip){
            const dx=tip[0]-grip[0],dy=tip[1]-grip[1];
            if(Math.abs(dx)+Math.abs(dy)<.02){ctx.drawImage(image,bx,by);return {image,x:bx,y:by};}
            const along=dx*ux+dy*uy;
            let previous=-160,oldWeight=0;
            for(let v=-160;v<340;v+=.5){
                const w=smooth((v-11)/(length-23)),projected=v+along*w;
                for(let q=Math.ceil(previous);q<=Math.floor(projected);q++){
                    weights[q+160]=oldWeight+(w-oldWeight)*(q-previous)/(projected-previous||1);
                }
                previous=projected;oldWeight=w;
            }
            const out=buffer.data;out.fill(0);
            for(let y=0;y<surface.height;y++)for(let x=0;x<surface.width;x++){
                const proj=(x+ox-root[0])*ux+(y+oy-root[1])*uy+160;
                const k=Math.floor(proj),w=weights[k]+(weights[k+1]-weights[k])*(proj-k);
                const sx=x+ox-bx-w*dx,sy=y+oy-by-w*dy;
                if(!(sx>=0 && sx<image.width-1 && sy>=0 && sy<image.height-1))continue;
                const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
                const p=(iy*image.width+ix)*4,r=p+4*image.width;
                const a=(1-fx)*(1-fy)*rgba[p+3],b=fx*(1-fy)*rgba[p+7];
                const c=(1-fx)*fy*rgba[r+3],d=fx*fy*rgba[r+7],alpha=a+b+c+d;
                if(alpha<.5)continue;
                const o=(x+y*surface.width)*4;out[o+3]=alpha;
                for(let j=0;j<3;j++)out[o+j]=(a*rgba[p+j]+b*rgba[p+4+j]+c*rgba[r+j]+d*rgba[r+4+j])/alpha;
            }
            paint.putImageData(buffer,0,0);ctx.drawImage(surface,ox,oy);
            return {image:surface,x:ox,y:oy};
        };
    }
    const arms=[
        makeArm(backArm,[58,116],[177,176],moves[0].rest),
        makeArm(upperArm,[231,104],[314,144],moves[1].rest),
        makeArm(leftArm,[129,214],[255,228],moves[2].rest),
        makeArm(rightArm,[246,242],[347,258],moves[3].rest)
    ];
    function render(t){
        ctx.drawImage(stage,0,0);
        const tips=[],panels=[],engagement=[];
        for(const move of moves){
            const [held,leaf]=move.pair;
            const progress=smooth((t-move.start)/move.span);
            const point=mix(move.pickup,grips[held],progress);
            point[1]-=move.lift*Math.sin(progress*Math.PI);
            const face=Math.cos(Math.PI*progress),scale=.76+.24*progress;
            const matrix=new DOMMatrix().translateSelf(...point).rotateSelf(move.angle*(1-progress))
                .scaleSelf(scale*Math.max(.065,Math.abs(face)),scale)
                .translateSelf(-grips[held][0],-grips[held][1]);
            panels.push({i:held,matrix,back:face>0});
            const pin=scenePoint(mix(hub,notches[move.join],.83));
            const fold=smooth((t-move.start-.05)/(move.span-.05));
            const leafMatrix=matrix.translate(...pin).rotate(move.leafAngle*(1-fold)).translate(-pin[0],-pin[1]);
            panels.push({i:leaf,matrix:leafMatrix,back:face>0});
            const engage=smooth((t-Math.max(0,move.start-.16))/Math.min(.16,move.start));
            const release=smooth((t-move.start-move.span-.085)/.21);
            tips.push(mix(mix(move.rest,point,engage),move.rest,release));
            engagement.push(engage*(1-release));
        }
        const layers=arms.map((draw,i)=>draw(tips[i]));
        // The star sits in front of the wrists and behind the gripping suckers.
        if(t>=1.14)ctx.drawImage(star,...origin,...size);
        else{
            const seat=smooth((t-.34)/.36),hubEdge=Math.cos(Math.PI*seat);
            const [hx,hy]=grips[centerIndex];
            ctx.save();ctx.translate(hx,hy);ctx.scale(Math.max(.065,Math.abs(hubEdge)),1);
            ctx.translate(-hx,-hy);ctx.drawImage(hubEdge>0?backs[centerIndex]:tiles[centerIndex],...origin,...size);ctx.restore();
            for(const {i,matrix,back} of panels){
                ctx.save();ctx.setTransform(matrix);ctx.drawImage(back?backs[i]:tiles[i],...origin,...size);ctx.restore();
            }
        }
        layers.forEach((arm,i)=>{
            if(engagement[i]===0)return;
            // Reveal the connected curl at pickup, then slip it behind the newly seated facet.
            ctx.save();ctx.globalAlpha=engagement[i];
            ctx.drawImage(arm.image,arm.x,arm.y);ctx.restore();
        });
    }
    let frame;
    function show(value){slider.value=Math.round(1000*value);render(value*duration);}
    function run(){
        cancelAnimationFrame(frame);
        const start=performance.now();
        function tick(now){const p=Math.max(0,Math.min(1,(now-start)/(1000*duration)));show(p);if(p<1)frame=requestAnimationFrame(tick);}
        frame=requestAnimationFrame(tick);
    }
    play.disabled=slider.disabled=false;show(0);
    play.onclick=run;
    canvas.onclick=run;
    slider.oninput=()=>{cancelAnimationFrame(frame);render(duration*slider.value/1000);};
})()
