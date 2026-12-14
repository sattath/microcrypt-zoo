// Run with node --test design-studies/diagonal-star.test.cjs.
const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('./diagonal-star-model.js');
const {add,sub,dot,cross,scale}=M;
const epsilon=1e-8;
const pairs=list=>list.flatMap((v,i)=>list.slice(i+1).map(w=>[v,w]));
const ids=[0,1,2,3,4,5];
const norm=p=>Math.hypot(...p);
const tetVolume=([a,b,c,d])=>Math.abs(dot(sub(d,a),cross(sub(b,a),sub(c,a))))/6;
const part=(id,t)=>{
    const pose=M.pose(id,t);
    return M.vertices.map(p=>add(pose.position,pose.rotate(sub(p,M.center))));
};
test('one closed, consistently wound mesh of eight congruent tetrahedra; six rigid copies',()=>{
    const incidence=new Map();
    for(const {ids} of M.surface)for(let i=0;i<3;i++){
        const a=ids[i],b=ids[(i+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(',');
        const directions=incidence.get(key)||[];directions.push(Math.sign(b-a));incidence.set(key,directions);
    }
    for(const edge of incidence.values())assert.deepEqual(edge.sort(),[-1,1]);
    const volumes=M.cells.map(c=>tetVolume(c.map(i=>M.vertices[i])));
    for(const v of volumes)assert.ok(Math.abs(v-2/3)<epsilon);
    const signed=M.surface.reduce((v,{ids:[i,j,k]})=>v+dot(M.vertices[i],cross(M.vertices[j],M.vertices[k]))/6,0);
    assert.ok(Math.abs(signed-16/3)<epsilon);
    for(const id of ids)for(let step=0;step<=46;step++){
        const t=step/10,v=part(id,t);
        for(const [i,j] of pairs(M.vertices.map((_,i)=>i)))assert.ok(Math.abs(norm(sub(v[i],v[j]))-norm(sub(M.vertices[i],M.vertices[j])))<epsilon);
        if(t===0)for(let i=0;i<v.length;i++)assert.ok(norm(sub(sub(v[i],v[0]),M.presentation(sub(M.vertices[i],M.vertices[0]))))<epsilon);
        if(t===M.duration)for(let i=0;i<v.length;i++)assert.ok(norm(sub(v[i],M.orient(M.vertices[i],id)))<epsilon);
    }
});
test('rotation stations stay separated along the entire initial path',()=>{
    const diameter=2*Math.max(...M.vertices.map(p=>norm(sub(p,M.center))));
    for(const [i,j] of pairs(ids)){
        const at=t=>sub(M.pose(i,t).position,M.pose(j,t).position);
        const a=at(0),delta=sub(at(1.10),a);
        const closest=Math.min(1,Math.max(0,-dot(a,delta)/dot(delta,delta)));
        assert.ok(norm(add(a,scale(delta,closest)))>diameter);
    }
});
const {intersectDuring}=require('./star-collision.cjs');
test('both insertions and the final diagonal slide have no solid interpenetration',()=>{
    for(const [start,end] of [[1.10,2.06],[2.06,3.04],[3.04,M.duration]]){
        for(const [i,j] of pairs(ids)){
            const a=part(i,start),b=part(j,start);
            const delta=id=>sub(M.pose(id,end).position,M.pose(id,start).position);
            for(const v of M.cells)for(const w of M.cells){
                assert.equal(intersectDuring(v.map(k=>a[k]),w.map(k=>b[k]),sub(delta(i),delta(j))),false);
            }
        }
    }
});
test('the finished twelve points occupy the vertices of the expected stellation',()=>{
    const positions=ids.flatMap(id=>M.vertices.map(p=>M.orient(p,id)));
    const peaks=new Set(positions.filter(p=>dot(p,p)===8).map(p=>p.join(',')));
    assert.equal(peaks.size,12);
    for(const key of peaks)assert.deepEqual(key.split(',').map(v=>Math.abs(Number(v))).sort(),[0,2,2]);
});
