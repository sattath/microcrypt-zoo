const starArtBase=new URL("../art/garden/octopus/",document.currentScript.src);
async function createGardenStarRenderer(canvas){
    const M=DiagonalStar,S=GardenStarMotion,{add,sub,scale,dot,cross,unit,phase}=M;
    const ctx=canvas.getContext('2d');
    const layer=document.createElement('canvas');layer.width=930;layer.height=600;
    const gl=layer.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl)throw new Error('WebGL unavailable');
    async function load(name){const image=new Image();image.src=new URL(name,starArtBase);await image.decode();return image;}
    const [stage,engraving,...images]=await Promise.all(['etched-star-stage.webp','../engraving-puzzle.webp',...[2,3,0,1].map(i=>'octopus-arm-'+i+'.webp')].map(load));
    function program(vs,fs,layout){
        function compile(type,source){
            const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
            if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;
        }
        const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,vs));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
        if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
        const buffer=gl.createBuffer(),stride=layout.reduce((n,[,k])=>n+k,0);
        const attrs=layout.map(([name,k])=>[gl.getAttribLocation(p,name),k]);
        return data=>{
            gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);let offset=0;
            for(const [location,k] of attrs){gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,k,gl.FLOAT,false,4*stride,4*offset);offset+=k;}
            gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STREAM_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/stride);
            for(const [location] of attrs)gl.disableVertexAttribArray(location);
        };
    }
    // Use true perspective for wood and the contact depth for each painted curl.
    const projectGL='vec4 clip(vec3 p){return vec4((p.x/310.-1.)*p.z,(1.-p.y/200.)*p.z,p.z-4.,p.z);}';
    const extensions=gl.getExtension('OES_standard_derivatives');
    const wood=program('attribute vec3 pos,n,grain,bary,rim;attribute float tone;varying vec3 N,G,B,E;varying float T;'+projectGL+
        'void main(){gl_Position=clip(pos);N=n;G=grain;B=bary;E=rim;T=tone;}',
        (extensions?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;varying vec3 N,G,B,E;varying float T;uniform sampler2D patina;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        void main(){float curl=noise(vec2(G.x*.6,G.z+G.y));float r=length(vec2(G.y+2.8,G.z*.7+2.1))*29.+5.*curl+1.4*noise(vec2(G.x*1.6,G.z*3.+G.y));
        float grain=.034*sin(r)+.024*sin(r*1.8+curl)+.095*(noise(vec2(G.x*4.,r*1.8))-.5);
        vec3 normal=normalize(N);float lit=dot(normal,normalize(vec3(-.40,.81,.43)));
        float light=.79+.37*lit+.12*max(0.,N.z);
        vec2 uv=vec2(G.x*.09+G.z*.23,G.y*.16+G.z*.45);
        vec3 sampleInk=texture2D(patina,abs(fract(uv*2.)*2.-1.)).rgb;
        float engraved=dot(sampleInk,vec3(.29,.57,.14))-.66;
        float hatch=sin(G.x*173.+G.y*68.+G.z*91.+4.*curl);
        float pores=noise(vec2(G.x*12.+G.z*4.,G.y*86.+G.z*94.));
        grain+=.43*engraved+.018*hatch-.090*smoothstep(.59,.86,pores)+.04*(noise(G.xy*58.+G.z*11.)-.5);
        vec3 col=mix(vec3(.59,.33,.13),vec3(.86,.61,.30),T)*light+grain*vec3(1.,.75,.44);
        vec3 widths=${extensions?'max(fwidth(B),vec3(.0001))':'vec3(.013)'};
        vec3 edges=mix(vec3(80.),B/widths,E);float edge=min(edges.x,min(edges.y,edges.z));col*=mix(.48,1.,smoothstep(-.35,1.55,edge));
        col+=vec3(.08,.056,.025)*smoothstep(.3,1.,edge)*(1.-smoothstep(1.,2.5,edge));
        gl_FragColor=vec4(col,1.);}`,[['pos',3],['n',3],['grain',3],['bary',3],['rim',3],['tone',1]]);
    const skin=program('attribute vec3 pos;attribute vec2 uv;varying vec2 V;'+projectGL+'void main(){V=uv;gl_Position=clip(pos);}',
        'precision mediump float;uniform sampler2D tex;varying vec2 V;void main(){vec4 p=texture2D(tex,V);if(p.a<.012)discard;gl_FragColor=vec4(p.rgb*p.a,p.a);}',[['pos',3],['uv',2]]);
    const swatch=document.createElement('canvas');swatch.width=swatch.height=64;
    swatch.getContext('2d').drawImage(engraving,51,45,15,22,0,0,64,64);
    const patina=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,patina);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,swatch);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    const boxes=[[58,116],[231,104],[129,214],[246,242]],roots=[[177,176],[314,144],[255,228],[347,258]];
    const arms=images.map((image,id)=>{
        const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
        for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
        const origin=roots[id],rest=S.rests[id],axis=unit(sub(rest,origin)),normal=[-axis[1],axis[0]];
        const root=add(origin,scale(axis,12)),length=Math.hypot(...sub(rest,root));
        const vertices=[],index=[];
        const cols=Math.ceil(image.width/5),rows=Math.ceil(image.height/5);
        for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
            const uv=[i/cols,j/rows],point=add(boxes[id],[uv[0]*image.width,uv[1]*image.height]);
            const v=sub(point,root);vertices.push({point,uv,u:dot(v,axis),v:dot(v,normal)});
            if(j<rows&&i<cols){const n=j*(cols+1)+i;index.push(n,n+1,n+cols+2,n,n+cols+2,n+cols+1);}
        }
        return function drawArm(tip,gripDepth,contact){
            const delta=sub(tip,root),len=Math.hypot(...delta),direction=unit(delta),perp=[-direction[1],direction[0]];
            const b=Math.min(len,length)/3,p1=add(root,scale(axis,b));
            // Retain some curl as the arm shortens to bring a piece close.
            const bend=Math.min(21,Math.max(0,length-len)*.36)*(id%2===0?1:-1);
            const p2=add(sub(tip,scale(direction,b)),scale(perp,bend));
            const tangent=unit(sub(tip,p2)),tipNormal=[-tangent[1],tangent[0]];
            const verts=vertices.map(({point,uv,u,v})=>{
                const s=Math.max(0,Math.min(1,u/length)),h=1-s;
                let projected=point;
                if(u>=length)projected=add(tip,add(scale(tangent,u-length),scale(tipNormal,v)));
                else if(u>0){
                    const c=[0,1].map(k=>h*h*h*root[k]+3*h*h*s*p1[k]+3*h*s*s*p2[k]+s*s*s*tip[k]);
                    const d=unit([0,1].map(k=>h*h*(p1[k]-root[k])+2*h*s*(p2[k]-p1[k])+s*s*(tip[k]-p2[k])));
                    projected=add(c,scale([-d[1],d[0]],v));
                }
                // Depth changes along the connected arm. The wrist remains behind
                // the work and its distal suckers curl around the contacted face.
                const reach=phase(s,.22,.78)*(1-phase(Math.hypot(point[0]-rest[0],point[1]-rest[1]),20,54));
                const z=62+(gripDepth+5.5-62)*phase(s,.05,.55)*contact-6.65*reach*contact;
                return [...projected,z,...uv];
            });
            gl.bindTexture(gl.TEXTURE_2D,tex);skin(index.flatMap(i=>verts[i]));
        };
    });
    const tones=[.87,.70,.96,.32,.46,.38];
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    function draw(t){
        gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        const parts=tones.map((_,i)=>S.pose(i,t)),data=[];
        ctx.drawImage(stage,0,0);
        parts.forEach(({position,rotate},i)=>{
            const world=M.vertices.map(v=>add(position,rotate(sub(v,M.center))));
            const heights=world.map(v=>dot(v,S.floorNormal)-S.ledgeHeight);
            const lowest=Math.min(...heights);
            if(lowest<.85){
                // Blend the nearest vertices so a change of contact face casts
                // a continuous shadow while the piece rotates.
                const weights=heights.map(h=>Math.exp(-9*(h-lowest)));
                const total=weights.reduce((sum,w)=>sum+w,0);
                const feet=world.map((v,j)=>S.project(sub(v,scale(S.up,heights[j]/dot(S.up,S.floorNormal)))));
                const mean=axis=>feet.reduce((sum,v,j)=>sum+weights[j]*v[axis],0)/total;
                const x=mean(0),y=mean(1);
                const variance=feet.reduce((sum,v,j)=>sum+weights[j]*(v[0]-x)**2,0)/total;
                ctx.save();
                ctx.translate(x,y+1);
                ctx.scale(14+1.45*Math.sqrt(variance),5+lowest*4);
                const shade=ctx.createRadialGradient(0,0,0,0,0,1);
                shade.addColorStop(0,'rgba(49,30,14,'+(.38*(1-phase(lowest,0,.85)))+')');
                shade.addColorStop(1,'rgba(49,30,14,0)');
                ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
            }
            const points=world.map(S.project);
            for(const f of M.surface){
                const normal=rotate(f.n),n=[dot(normal,S.right),dot(normal,S.up),dot(normal,S.front)];
                f.ids.forEach((v,j)=>data.push(...points[v],...n,...M.vertices[v],Number(j===0),Number(j===1),Number(j===2),...f.edges,tones[i]));
            }
        });
        gl.bindTexture(gl.TEXTURE_2D,patina);wood(data);
        const tips=S.hands(t),ids=t<1.02?[5,0,3,1]:[5,0,4,2];
        arms.forEach((arm,i)=>{
            const id=ids[i],p=parts[id],z=S.distance(add(p.position,p.rotate(sub(S.woodGrip[id],M.center))));
            let contact=1-S.release(i,t);
            if(i>=2&&t>.94&&t<1.10)contact*=Math.abs(2*phase(t,.94,1.10)-1);
            arm(tips[i],z,contact);
        });
        ctx.drawImage(layer,0,0,620,400);
    }
    return draw;
}

if(document.querySelector('#play'))(async()=>{
    const canvas=document.querySelector('canvas'),play=document.querySelector('#play');
    const slider=document.querySelector('input'),status=document.querySelector('output'),S=GardenStarMotion;
    const render=await createGardenStarRenderer(canvas);
    function draw(t){
        render(t);
        slider.value=Math.round(t*1000);
        status.textContent=t<.12?'Four pieces in the arms. Two on the ledge.':t<1.10?'Fitting the first pairs':t<1.84?'Picking up and seating the ledge pieces':t<2.06?'Two mirror-image halves':t<2.54?'Joining along the diagonal':'The finished Diagonal Star';
    }
    let frame=0,time=0;
    function stop(){cancelAnimationFrame(frame);frame=0;play.textContent=time>=S.duration?'Replay':'Play solve';}
    function run(){
        if(frame){stop();return;}if(time>=S.duration)time=0;const start=performance.now()-time*1000;
        play.textContent='Pause';
        function tick(now){time=Math.max(0,Math.min(S.duration,(now-start)/1000));draw(time);if(time<S.duration)frame=requestAnimationFrame(tick);else stop();}
        frame=requestAnimationFrame(tick);
    }
    function seek(t){time=t;stop();draw(time);}
    play.disabled=slider.disabled=false;play.onclick=canvas.onclick=run;
    canvas.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();run();}};
    slider.oninput=()=>seek(Number(slider.value)/1000);
    document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>seek(Number(b.dataset.time)));
    draw(0);
})().catch(e=>{document.querySelector('output').textContent='The study could not load.';console.error(e);});
