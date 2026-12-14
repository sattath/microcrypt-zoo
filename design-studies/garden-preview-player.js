// The opening pose and every moving frame use the same sRGB canvas.
function createOctopusPuzzle(container, reducedMotion) {
    const canvas=document.createElement('canvas');
    canvas.width=620; canvas.height=400;
    canvas.style.cssText='display:block;width:100%;height:100%';
    const still=document.createElement('img');
    still.alt=''; still.src='design-studies/etched-star-opening.webp';
    still.style.cssText=canvas.style.cssText;
    let draw,openingPixels,frame=0,active=false,ended=false,loading,video;
    function start(){
        cancelAnimationFrame(frame);
        ended=false;
        if(video){
            if(video.readyState<1)return;
            video.currentTime=reducedMotion.matches?video.duration:0;
            if(!reducedMotion.matches)video.play().catch(()=>{still.src='design-studies/etched-star-finished.webp';container.replaceChildren(still);});
            return;
        }
        if(!draw)return;
        if(reducedMotion.matches){draw(GardenStarMotion.duration);ended=true;return;}
        canvas.getContext('2d').putImageData(openingPixels,0,0);
        let startTime;
        function tick(now){
            startTime??=now;
            const t=Math.min((now-startTime)/1000,GardenStarMotion.duration);
            if(t>.12)draw(t);
            if(t<GardenStarMotion.duration)frame=requestAnimationFrame(tick);
            else ended=true;
        }
        frame=requestAnimationFrame(tick);
    }
    function loadFilm(){
        // Keep the decoded first frame on screen while idle, including on replay.
        video=document.createElement('video');
        video.muted=video.playsInline=true;
        video.preload='auto';
        video.style.cssText=canvas.style.cssText;
        video.onloadeddata=()=>{
            if(!container.contains(still))return;
            container.replaceChildren(video);
            if(active)start();
        };
        video.onended=()=>{ended=true;};
        video.src='design-studies/etched-star-solve.mp4';
    }
    container.parentElement.addEventListener('click',event=>{
        if(active && ended && event.target.closest('[data-kind="octopus"]'))start();
    });
    return {
        setup(enabled){
            if(!enabled)return;
            Object.assign(container.style,{left:(954/1530*100)+'%',top:(338/1020*100)+'%',
                width:(558/1530*100)+'%',height:(360/1020*100)+'%'});
            container.replaceChildren(draw?canvas:video?.readyState>=2?video:still);
            loading??=createGardenStarRenderer(canvas).then(render=>{
                draw=render;draw(0);
                openingPixels=canvas.getContext('2d').getImageData(0,0,620,400);
                if(!container.contains(still))return;
                container.replaceChildren(canvas);
                if(active)start();
            }).catch(loadFilm);
        },
        engage(wanted){
            if(wanted===active)return;
            active=wanted;
            if(active)start();
            else{
                cancelAnimationFrame(frame);ended=false;
                if(video){video.pause();if(video.readyState>=1)video.currentTime=0;}
                if(draw)canvas.getContext('2d').putImageData(openingPixels,0,0);
                else still.src='design-studies/etched-star-opening.webp';
            }
        }
    };
}
