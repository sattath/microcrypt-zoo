const {sub,dot,cross}=require('./diagonal-star-model.js');
const epsilon=1e-8,norm=p=>Math.hypot(...p);
const pairs=list=>list.flatMap((v,i)=>list.slice(i+1).map(w=>[v,w]));
function axesFor(a,b){
    const edges=t=>pairs(t).map(([p,q])=>sub(p,q));
    const normals=t=>t.map((_,i)=>{const [p,q,r]=t.filter((_,j)=>j!==i);return cross(sub(q,p),sub(r,p));});
    return [...normals(a),...normals(b),...edges(a).flatMap(e=>edges(b).map(f=>cross(e,f)))].filter(v=>norm(v)>epsilon);
}
// Swept separating-axis test. Each solve stage is a straight translation in
// configuration space, with the same easing for all moving components. A
// common open overlap interval on all axes means positive-volume penetration.
function intersectDuring(a,b,velocity){
    let enter=0,leave=1;
    for(const axis of axesFor(a,b)){
        const av=a.map(v=>dot(v,axis)),bv=b.map(v=>dot(v,axis)),speed=dot(velocity,axis);
        const low=Math.min(...bv)-Math.max(...av)+epsilon,high=Math.max(...bv)-Math.min(...av)-epsilon;
        if(Math.abs(speed)<epsilon){if(low>=0||high<=0)return false;continue;}
        enter=Math.max(enter,Math.min(low/speed,high/speed));leave=Math.min(leave,Math.max(low/speed,high/speed));
        if(enter>=leave)return false;
    }
    return true;
}
module.exports={axesFor,intersectDuring};
