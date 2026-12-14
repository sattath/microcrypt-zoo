const test=require('node:test'),assert=require('node:assert/strict');
const M=require('./diagonal-star-model.js'),S=require('./garden-star-motion.js');
const {axesFor,intersectDuring}=require('./star-collision.cjs');
const {add,sub,dot,scale,unit}=M,ids=[0,1,2,3,4,5],eps=1e-7;
function points(id,t){
    const p=S.pose(id,t);
    return M.vertices.map(v=>add(p.position,p.rotate(sub(v,M.center))));
}
const close=(a,b)=>assert.ok(Math.hypot(...sub(a,b))<eps);
function ground(i,t){return Math.min(...points(i,t).map(v=>dot(v,S.floorNormal)-S.ledgeHeight));}
test('four material-point grips at rest, then two supported ledge pickups',()=>{
    for(const [arm,piece] of [[0,5],[1,0],[2,3],[3,1]])close(S.contact(piece,0),S.hands(0)[arm]);
    for(const i of [2,4]){
        const initial=points(i,0);
        assert.ok(initial.filter(v=>Math.abs(dot(v,S.floorNormal)-S.ledgeHeight)<eps).length>=3);
        for(let t=0;t<=1.10;t+=.01)points(i,t).forEach((v,j)=>close(v,initial[j]));
        assert.ok(ground(i,1.36)>.01);
    }
    for(let n=0;n<=274;n++){
        const t=n/100;for(const i of ids)assert.ok(ground(i,t)>-eps);
        for(const [arm,id] of [[0,5],[1,0]])if(t<=2.54)close(S.hands(t)[arm],S.contact(id,t));
        if(t<=.94||t>=1.10&&t<=1.87){
            close(S.hands(t)[2],S.contact(t<=.94?3:4,t));close(S.hands(t)[3],S.contact(t<=.94?1:2,t));
        }
    }
    close(S.hands(S.duration)[0],S.contact(5,S.duration));
    assert.ok(Math.abs(Math.min(...ids.map(i=>ground(i,S.duration))))<eps);
});
test('two seated rigid triples, a visible pause, then the diagonal lock',()=>{
    for(const i of ids){
        const v=points(i,1.85),w=points(i,2.05),end=points(i,S.duration);
        v.forEach((p,j)=>{close(p,w[j]);close(sub(v[j],v[0]),sub(end[j],end[0]));});
        end.forEach((p,j)=>close(sub(p,end[0]),M.orient(sub(M.vertices[j],M.vertices[0]),i)));
    }
    const rel=t=>sub(S.pose(0,t).position,S.pose(3,t).position);
    const dir=unit(sub(rel(2.54),rel(2.05)));close(dir,unit([-1,-1,-1]));
});
// Prove rotating transfers over intervals. An axis gap greater than both
// solids' maximum possible vertex travel rules out contact everywhere in the
// interval. Refine near misses. No sample-only acceptance or skipped endpoints.
function rotatingClear(i,j,a,b){
    const cache=new Map();
    function state(t){
        if(!cache.has(t))cache.set(t,[points(i,t),points(j,t)]);return cache.get(t);
    }
    const mid=(a+b)/2;
    const bound=[i,j].map(id=>{
        const start=S.pose(id,a).position,end=S.pose(id,b).position,p=S.pose(id,mid).position;
        const arc=sub(p,scale(add(start,end),.5));
        const staticPart=points(id,a).every((v,k)=>Math.hypot(...sub(v,points(id,b)[k]))<eps);
        // Nlerp between shortest unit quaternions rotates at most four radians
        // per unit progress. Smoothstep's maximum derivative is 1.5.
        return staticPart?0:1.5*(Math.hypot(...sub(end,start))+4*Math.hypot(...arc)+4*Math.sqrt(5))/(b-a);
    });
    for(const c of M.cells)for(const d of M.cells){
        function prove(l,h,depth){
            const [p,q]=state((l+h)/2),x=c.map(k=>p[k]),y=d.map(k=>q[k]);
            if(bound[0]+bound[1]===0){assert.equal(intersectDuring(x,y,[0,0,0]),false);return;}
            const travel=(bound[0]+bound[1])*(h-l)/2;
            for(const axis of [[1,0,0],[0,1,0],[0,0,1],...axesFor(x,y)]){
                const u=x.map(v=>dot(v,axis)),v=y.map(p=>dot(p,axis));
                const gap=Math.max(Math.min(...u)-Math.max(...v),Math.min(...v)-Math.max(...u));
                if(gap>travel*Math.hypot(...axis)+1e-10)return;
            }
            assert.ok(depth<20,'Uncertified transfer '+[i,j,l,h]);
            prove(l,(l+h)/2,depth+1);prove((l+h)/2,h,depth+1);
        }
        prove(a,b,0);
    }
}
test('no interpenetration anywhere along either pickup or any insertion',()=>{
    for(const i of ids)for(let j=i+1;j<6;j++){
        for(const [a,b] of [[.12,.59],[1.10,1.48]])rotatingClear(i,j,a,b);
        for(const [a,b] of [[.61,.94],[1.50,1.84],[2.06,2.53]]){
            const p=points(i,a),q=points(j,a);
            const delta=id=>sub(S.pose(id,b).position,S.pose(id,a).position);
            for(const c of M.cells)for(const d of M.cells)
                assert.equal(intersectDuring(c.map(k=>p[k]),d.map(k=>q[k]),sub(delta(i),delta(j))),false);
        }
    }
});
test('pieces start large and keep their apparent scale through the final lock',()=>{
    for(const i of ids){
        const magnification=t=>1/S.distance(S.pose(i,t).position);
        const final=magnification(S.duration);
        assert.ok(magnification(0)/final>.60);
        for(let t=2.06;t<=2.54;t+=.01)assert.ok(Math.abs(magnification(t)/final-1)<.02);
    }
});

test('the puzzle stays inside the illustrated crop throughout playback',()=>{
    for(let frame=0;frame<=165;frame++){
        const t=S.duration*frame/165;
        for(const id of ids)for(const vertex of points(id,t)){
            const [x,y]=S.project(vertex);
            assert.ok(x>=4 && x<=616 && y>=4 && y<=396, 'Clipped puzzle at '+t);
        }
    }
});
