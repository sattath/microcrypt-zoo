// Reconstruction of Coffin, The Puzzling World of Polyhedral Dissections,
// chapter 7, figures 86–89. Coordinates use the rhombic dodecahedron with
// axial vertices at ±2 and cubic vertices at (±1,±1,±1).
const DiagonalStar = (() => {
    const add=(a,b)=>a.map((v,i)=>v+b[i]);
    const sub=(a,b)=>a.map((v,i)=>v-b[i]);
    const scale=(a,k)=>a.map(v=>v*k);
    const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const unit=a=>scale(a,1/Math.hypot(...a));
    const mix=(a,b,t)=>add(a,scale(sub(b,a),t));
    function ease(t){ t=Math.max(0,Math.min(1,t));return t*t*(3-2*t); }
    function phase(t,start,end){return ease((t-start)/(end-start));}
    const vertices=[[-2,0,2],[-2,0,0],[-1,1,1],[-1,-1,1],[0,0,2],[0,0,0],[2,0,2],[2,0,0],[1,1,1],[1,-1,1]];
    const cells=[[0,1,2,3],[0,4,2,3],[5,4,2,3],[6,7,8,9],[6,4,8,9],[5,4,8,9],[5,4,9,3],[5,4,8,2]];
    const skin=new Map();
    for(const cell of cells)for(let i=0;i<4;i++){
        const tri=cell.filter((_,k)=>k!==i),key=tri.slice().sort((a,b)=>a-b).join(',');
        if(skin.has(key)){skin.delete(key);continue;}
        let [a,b,c]=tri.map(j=>vertices[j]);
        if(dot(cross(sub(b,a),sub(c,a)),sub(vertices[cell[i]],a))>0)tri.reverse();
        skin.set(key,tri);
    }
    const surface=[...skin.values()].map(ids=>{
        const [a,b,c]=ids.map(i=>vertices[i]);
        return {ids,n:unit(cross(sub(b,a),sub(c,a)))};
    });
    // Hide the triangulation across coplanar portions of a continuous wooden face.
    for(const f of surface)f.edges=f.ids.map((_,i)=>{
        const a=f.ids[(i+1)%3],b=f.ids[(i+2)%3];
        const neighbor=surface.find(g=>g!==f&&g.ids.includes(a)&&g.ids.includes(b));
        return neighbor&&dot(f.n,neighbor.n)>.99999?0:1;
    });
    const center=[0,0,1];
    const camera=unit([4,2.9,-5]),vertical=unit(cross(camera,unit(cross([0,1,0],camera))));
    const right=vertical,up=unit(cross(camera,right));
    const order=[2,1,5,3,4,0],travel=[[0,0,0],[4,0,-4],[-4,4,0]];
    function orient(p,id){
        const sign=id<3?1:-1,v=[p[0],sign*p[1],sign*p[2]];
        switch(id%3){case 1:return [v[2],v[0],v[1]];case 2:return [v[1],v[2],v[0]];default:return v;}
    }
    function axisRotation(p,axis,angle){
        return add(add(scale(p,Math.cos(angle)),scale(cross(axis,p),Math.sin(angle))),scale(axis,dot(axis,p)*(1-Math.cos(angle))));
    }
    // Quaternion interpolation rotates every copy about the middle of its own stock.
    function quaternion(id){
        const angle=[0,2*Math.PI/3,-2*Math.PI/3][id%3]/2;
        const xyz=scale(unit([1,1,1]),Math.sin(angle)),w=Math.cos(angle);
        let q=id<3?[...xyz,w]:[w,xyz[2],-xyz[1],-xyz[0]];
        if(q[3]<0)q=q.map(v=>-v);return q;
    }
    const orientations=Array.from({length:6},(_,id)=>quaternion(id));
    // Present the sawtooth profile first, as one would when laying out the real pieces.
    const localFront=unit([1.25,4,-2.35]),localRight=unit(cross([0,0,-1],localFront));
    const localUp=cross(localFront,localRight);
    const presentation=p=>add(add(scale(right,dot(p,localRight)),scale(up,dot(p,localUp))),scale(camera,dot(p,localFront)));
    function fromRotation(fn){
        const [a,b,c]=[[1,0,0],[0,1,0],[0,0,1]].map(fn);
        const trace=a[0]+b[1]+c[2];
        // Use the largest quaternion component for stability at half turns.
        const q=[1+a[0]-b[1]-c[2],1-a[0]+b[1]-c[2],1-a[0]-b[1]+c[2],1+trace];
        const index=q.indexOf(Math.max(...q)),k=2*Math.sqrt(q[index]);
        return [[k/4,(a[1]+b[0])/k,(a[2]+c[0])/k,(b[2]-c[1])/k],
                [(a[1]+b[0])/k,k/4,(b[2]+c[1])/k,(c[0]-a[2])/k],
                [(a[2]+c[0])/k,(b[2]+c[1])/k,k/4,(a[1]-b[0])/k],
                [(b[2]-c[1])/k,(c[0]-a[2])/k,(a[1]-b[0])/k,k/4]][index];
    }
    const dot4=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
    const initial=fromRotation(presentation);
    function pose(id,t){
        const sign=id<3?1:-1,index=id%3;
        const half=[2*sign,2*sign,2*sign],offset=scale(travel[index],sign),seat=orient(center,id);
        const cell=order[id],grid=add(scale(right,5.6*(cell%3-1)),scale(up,cell<3?2.9:-2.9));
        const orienting=phase(t,.10,1.10);
        const insert=index===1?phase(t,1.16,2.05):index===2?phase(t,2.09,3.02):0;
        const lock=phase(t,3.44,4.38);
        const home=add(seat,add(scale(half,1-lock),scale(offset,1-insert)));
        const position=mix(grid,home,orienting),target=orientations[id];
        const signQ=dot4(initial,target)<0?-1:1;
        const q=initial.map((v,k)=>v*(1-orienting)+signQ*target[k]*orienting);
        const length=Math.hypot(...q),v=q.slice(0,3).map(n=>n/length),w=q[3]/length;
        return {position,rotate:p=>add(p,scale(cross(v,add(cross(v,p),scale(p,w))),2))};

    }
    const duration=4.60;
    return {vertices,cells,surface,center,camera,right,up,pose,orient,presentation,fromRotation,duration,phase,
        add,sub,scale,dot,cross,unit,axisRotation};
})();
if(typeof module!=='undefined')module.exports=DiagonalStar;
