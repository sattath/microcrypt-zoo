// The unaltered rigid Diagonal Star pieces, staged for four painted arms.
const GardenStarMotion=(()=>{
    const M=typeof DiagonalStar!=='undefined'?DiagonalStar:require('./diagonal-star-model.js');
    const {add,sub,scale,dot,unit,cross,phase}=M;
    const mix=(a,b,t)=>add(a,scale(sub(b,a),t));
    const front=unit([3.2,1.3,-5.7]),diagonal=unit([1,1,1]);
    const right=unit(sub(diagonal,scale(front,dot(diagonal,front)))),up=cross(front,right);
    const focal=569,eye=12.5,center=[230,246];
    const rests=[[107,258],[251,178],[155,294],[286,313]];
    const openingHands=[[108,237],[244.5,172.9],[187.5,290.8],[295,303]];
    const duration=2.74;
    const distance=p=>eye-dot(p,front);
    function project(p){const z=distance(p);return [center[0]+focal*dot(p,right)/z,center[1]-focal*dot(p,up)/z,z];}
    function unproject(x,y,z){return add(scale(front,z),add(scale(right,(x-center[0])*(eye-z)/focal),scale(up,(center[1]-y)*(eye-z)/focal)));}
    const showroom=p=>add(scale(right,dot(M.presentation(p),M.right)),add(scale(up,dot(M.presentation(p),M.up)),scale(front,dot(M.presentation(p),M.camera))));
    // Rotate the held orientation just far enough for a long flat face to
    // bear on the ledge. Both resting pieces consequently show the same saddle.
    const floorNormal=unit(add(up,scale(front,-.116)));
    const from=showroom(unit([0,1,1])),onto=scale(floorNormal,-1);
    const footAxis=unit(cross(from,onto)),footAngle=Math.acos(dot(from,onto));
    const onStone=p=>M.axisRotation(showroom(p),footAxis,footAngle);
    const ledgeHeight=dot(unproject(87,340,-10),floorNormal);
    const initialQ=Array.from({length:6},(_,i)=>M.fromRotation(i===2||i===4?onStone:showroom)),targetQ=Array.from({length:6},(_,i)=>M.fromRotation(p=>M.orient(p,i)));
    function rotation(i,f){
        const target=targetQ[i],sign=initialQ[i].reduce((s,v,k)=>s+v*target[k],0)<0?-1:1;
        const q=initialQ[i].map((v,k)=>v*(1-f)+sign*f*target[k]),len=Math.hypot(...q);
        const xyz=scale(q.slice(0,3),1/len),w=q[3]/len;
        return p=>add(p,scale(cross(xyz,add(cross(xyz,p),scale(p,w))),2));
    }
    const side=i=>i<3?1:-1;
    const openingArm=[1,3,null,2,null,0];
    const approach=[[0,0,0],[-1,0,-2],[-2.65,0,0],[0,1.25,-1.25],[-1,0,2],[0,0,0]];
    const workHeight=scale(up,1.12);
    const split=1.07;
    const ready=i=>add(M.orient(M.center,i),add(scale([1,1,1],split*side(i)),add(setDown,workHeight)));
    const role=i=>i<3?i:(i-2)%3;
    const delta=i=>approach[i];
    const station=i=>add(ready(i),delta(i));
    // An actual material point on each piece, carried unchanged from pickup to release.
    const initialDepths=[-4,-3,-5,-2,-8,-6];
    const finalBase=Math.min(...targetQ.flatMap((_,i)=>M.vertices.map(v=>dot(M.orient(v,i),floorNormal))));
    const setDown=scale(up,(ledgeHeight-finalBase)/dot(up,floorNormal));
    const gripFace=[4,6,3,11,7,15];
    const woodGrip=gripFace.map(k=>scale(M.surface[k].ids.map(j=>M.vertices[j]).reduce(add),1/3));
    const home=Array.from({length:6},(_,i)=>{
        const held=openingArm[i]!==null,z=initialDepths[i];
        if(held){
            const [x,y]=openingHands[openingArm[i]],offset=showroom(sub(woodGrip[i],M.center));
            return sub(unproject(x,y,z+dot(offset,front)),offset);
        }
        const px=i===2?401:87;
        const p=unproject(px,320,z);
        const bottom=Math.min(...M.vertices.map(v=>dot(add(p,onStone(sub(v,M.center))),floorNormal)));
        return add(p,scale(up,(ledgeHeight-bottom)/dot(up,floorNormal)));
    });
    const liftArc=[[0,0,0],[0,0,0],[1,0,0],[0,0,0],[0,0,0],[0,0,0]];
    function pose(i,t){
        const k=role(i), lift=k===2?phase(t,1.10,1.48):phase(t,.12,.59);
        const slide=k===1?phase(t,.61,.94):k===2?phase(t,1.50,1.84):0;
        const lock=phase(t,2.06,2.53);
        let position=mix(home[i],station(i),lift);
        // Lift around the occupied socket before lining up with its insertion axis.
        position=add(position,scale(liftArc[i],4*lift*(1-lift)));
        position=sub(position,scale(delta(i),slide));
        position=add(position,scale(sub(scale([1,1,1],-split*side(i)),workHeight),lock));
        return {position,rotate:rotation(i,lift)};
    }
    function contact(i,t){const p=pose(i,t);return project(add(p.position,p.rotate(sub(woodGrip[i],M.center)))).slice(0,2);}
    function release(i,t){
        // The left curl steadies the completed star on the ledge.
        if(i===0)return 0;
        return i===1?phase(t,2.54,duration):phase(t,1.87,2.06);
    }
    function hands(t){
        const transfer=phase(t,.94,1.10);
        function reachFor(held,parked){
            const tip=mix(contact(held,t),contact(parked,t),transfer);
            // Clear the wood on release, then approach the ledge from above.
            tip[1]-=15*4*transfer*(1-transfer);
            return tip;
        }
        return [contact(5,t),contact(0,t),
            reachFor(3,4),
            reachFor(1,2)].map((v,i)=>{
                return mix(v,rests[i],release(i,t));
            });
    }
    return {duration,pose,hands,contact,release,home,woodGrip,front,right,up,rests,project,distance,floorNormal,ledgeHeight};
})();
if(typeof module!=='undefined')module.exports=GardenStarMotion;
