(() => {
    const M=DiagonalStar,{add,sub,dot,cross,scale,axisRotation}=M;
    const $=id=>document.getElementById(id);
    const canvas=$('view'),slider=$('time'),play=$('play'),caption=$('caption');
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
    if(!gl){caption.textContent='This preview needs WebGL. Enable graphics acceleration and reload to see the 3D assembly.';return;}
    const vertex=`attribute vec3 pos,norm,local,bary,edge;
        attribute float wood;varying vec3 N,P,B,E;varying float W;
        void main(){gl_Position=vec4(pos,1.);N=norm;P=local;B=bary;E=edge;W=wood;}`;
    const derivatives=gl.getExtension('OES_standard_derivatives');
    const fragment=(derivatives?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;
        varying vec3 N,P,B,E;varying float W;
        float hash(vec3 v){return fract(sin(dot(v,vec3(127.1,311.7,74.7)))*43758.5453);}
        float noise(vec3 v){vec3 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
            return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
                mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
        void main(){
            vec3 p=P+vec3(0.,W*1.8,0.);
            float ripple=noise(p*vec3(.5,2.,2.));
            float ring=length(vec2(p.y+2.9,p.z*.67+1.4))*22.+ripple*2.8;
            float fiber=noise(p*vec3(.8,67.,57.));
            float grain=.023*sin(ring)+.018*sin(ring*2.+ripple*3.)+.063*(fiber-.5)+.05*(ripple-.5);
            vec3 timber=mix(vec3(.52,.31,.18),vec3(.85,.62,.37),W);
            float diffuse=max(0.,dot(normalize(N),normalize(vec3(-.43,.72,.55))));
            float light=.63+.46*diffuse+.055*N.z;
            vec3 widths=${derivatives?'max(fwidth(B),vec3(.0001))':'vec3(.015)'};
            vec3 d=mix(vec3(100.),B/widths,E);float rim=min(d.x,min(d.y,d.z));
            vec3 color=(timber+grain*vec3(.95,.68,.42))*light;
            color*=mix(.58,1.,smoothstep(-.2,1.05,rim));
            color+=vec3(.045,.033,.016)*(1.-smoothstep(1.,2.2,rim))*smoothstep(.35,1.,rim);
            gl_FragColor=vec4(color,1.);
        }`;
    function shader(type,source){
        const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for(const [name,n,offset] of [['pos',3,0],['norm',3,3],['local',3,6],['bary',3,9],['edge',3,12],['wood',1,15]]){
        const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,64,4*offset);
    }
    gl.enable(gl.DEPTH_TEST);
    let time=0,single=false,yaw=0,pitch=0,frame=0,last=0;
    const grainTone=[.78,.67,.91,.23,.38,.18];
    function basis(){
        const front=axisRotation(axisRotation(M.camera,M.up,yaw),axisRotation(M.right,M.up,yaw),pitch);
        const right=axisRotation(M.right,M.up,yaw);
        return [right,cross(front,right),front];
    }
    function draw(){
        const pixelRatio=Math.min(2,window.devicePixelRatio||1);
        const w=Math.round(canvas.clientWidth*pixelRatio),h=Math.round(canvas.clientHeight*pixelRatio);
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        const [right,up,front]=basis(),project=p=>[dot(p,right),dot(p,up),dot(p,front)];
        const parts=Array.from({length:single?1:6},(_,id)=>{
            const pose=M.pose(id,time);
            const transform=single?M.presentation:pose.rotate;
            const world=M.vertices.map(v=>add(transform(sub(v,M.center)),single?[0,0,0]:pose.position));
            return {id,points:world.map(project),normal:n=>project(transform(n))};
        });
        // Frame the entire solve at its current physical scale. Keep the optical
        // center fixed so that the diagonal translation remains visible.
        let ex=0,ey=0;
        for(const part of parts)for(const [x,y] of part.points){ex=Math.max(ex,Math.abs(x));ey=Math.max(ey,Math.abs(y));}
        const margin=single?1.38:1.14;
        const zoom=Math.min(w/(2*Math.max(ex,.1)),h/(2*Math.max(ey,.1)))/margin;
        const data=[];
        for(const p of parts)for(const f of M.surface){
            const n=p.normal(f.n);
            f.ids.forEach((v,j)=>{
                const [x,y,z]=p.points[v];
                data.push(2*x*zoom/w,2*y*zoom/h,-z/40,...n,...M.vertices[v],Number(j===0),Number(j===1),Number(j===2),...f.edges,grainTone[p.id]);
            });
        }
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,data.length/16);
        caption.textContent=single?'One of six identical pieces. Turn it to see the two pointed ends and the saddle between them.':
            time<.12?'Six identical pieces. The two wood tones mark the groups that will form the halves.':
            time<1.12?'Turn the pieces into position, one group of three on each side.':
            time<2.08?'Slide a second piece across the first in each group.':
            time<3.03?'Seat the third piece in each group to complete the mirror-image halves.':
            time<3.45?'Two halves. Their open channels face one another.':
            time<4.38?'Slide the two halves together along the diagonal.':'Six pieces interlock to form a twelve-pointed star.';
        slider.value=Math.round(time*1000);
    }
    function stop(){cancelAnimationFrame(frame);frame=0;play.textContent=time>=M.duration?'Replay':'Play solve';}
    function tick(now){
        time=Math.min(M.duration,time+(now-last)/1000);last=now;draw();
        if(time<M.duration)frame=requestAnimationFrame(tick);else stop();
    }
    play.onclick=()=>{if(frame){stop();return;}if(time>=M.duration)time=0;last=performance.now();play.textContent='Pause';frame=requestAnimationFrame(tick);};
    slider.oninput=()=>{time=Number(slider.value)/1000;stop();draw();};
    for(const b of document.querySelectorAll('[data-t]'))b.onclick=()=>{time=Number(b.dataset.t);stop();draw();};
    function mode(inspect){
        stop();single=inspect;yaw=0;pitch=0;
        $('assembly').setAttribute('aria-pressed',String(!inspect));$('piece').setAttribute('aria-pressed',String(inspect));
        $('transport').hidden=inspect;draw();
    }
    $('piece').onclick=()=>mode(true);$('assembly').onclick=()=>mode(false);
    let drag=null;
    canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
    canvas.onpointermove=e=>{if(!drag)return;yaw+=(drag[0]-e.clientX)*.01;pitch=Math.max(-1.5,Math.min(1.5,pitch+(e.clientY-drag[1])*.01));drag=[e.clientX,e.clientY];draw();};
    canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
    canvas.onkeydown=e=>{const dirs={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};if(dirs[e.key]){e.preventDefault();yaw+=dirs[e.key][0];pitch=Math.max(-1.5,Math.min(1.5,pitch+dirs[e.key][1]));draw();}};
    $('export').onclick=()=>{
        const lines=['# Diagonal star. One model unit is arbitrary.'];
        for(let id=0;id<(single?1:6);id++){
            lines.push('o Piece_'+(id+1));
            for(const v of M.vertices)lines.push('v '+(single?sub(v,M.center):M.orient(v,id)).join(' '));
            for(const f of M.surface)lines.push('f '+f.ids.map(i=>1+i+id*M.vertices.length).join(' '));
        }
        const a=document.createElement('a'),url=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/plain'}));
        a.href=url;a.download=single?'diagonal-star-piece.obj':'diagonal-star-six-pieces.obj';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    new ResizeObserver(draw).observe(canvas);draw();
})();
