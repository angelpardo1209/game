const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const menu = document.getElementById("menu");
const startBtn = document.getElementById("startBtn");
const hud = document.getElementById("hud");
const highscoreEl = document.getElementById("highscore");
const bgMusic = document.getElementById("bgMusic");

let highscore = 0;
let gameRunning = false;
let infiniteLife = false;
const maxScore = 100_000_000;

// Música
bgMusic.volume = 0.5;
document.getElementById("playMusic").addEventListener("click", ()=> bgMusic.play());
document.getElementById("pauseMusic").addEventListener("click", ()=> bgMusic.pause());
document.getElementById("volumeControl").addEventListener("input", e=> bgMusic.volume=e.target.value);

// Jogador
const player = { x:400, y:300, size:20, color:"#0f0", speed:4, life:100 };

// Armas
let currentWeapon = 'pistol';
const weapons = {
    pistol: {damage:10, cooldown:300, size:5, speed:6},
    machine: {damage:5, cooldown:100, size:4, speed:8},
    bazooka: {damage:30, cooldown:12, size:12, speed:4}
};
let lastShot = 0;

// Balas e jato de mijo
let bullets = [];
let peeShots = [];
const peeColor = "#ff0";

// Inimigos
let enemies = [];
const maxEnemies = 5;
const enemySpeed = 0.5;
function spawnEnemy() { enemies.push({ x:Math.random()*(canvas.width-20), y:Math.random()*(canvas.height-20), size:20, color:"#f00", speed:enemySpeed, alive:true }); }
for(let i=0;i<maxEnemies;i++) spawnEnemy();

// Bosses
let bosses = [];
const bossSpawnPoints = [50,200,500,1000,5000];
const bossSize = 60;

// Cidade
let buildings = [];
let houses = [];
function generateCity() {
    buildings = [];
    houses = [];
    // Prédios grandes
    for(let i=0;i<10;i++){
        const w = 50 + Math.random()*50;
        const h = 100 + Math.random()*150;
        const x = Math.random()*(canvas.width - w);
        const y = canvas.height - h;
        buildings.push({x,y,w,h,color: `rgb(${50+Math.random()*100},${50+Math.random()*100},${50+Math.random()*100})`});
    }
    // Casas pequenas/médias
    for(let i=0;i<15;i++){
        const w = 30 + Math.random()*30;
        const h = 30 + Math.random()*50;
        const x = Math.random()*(canvas.width - w);
        const y = canvas.height - h;
        houses.push({x,y,w,h,color:`rgb(${100+Math.random()*100},${50+Math.random()*50},${50+Math.random()*50})`, roofColor:`rgb(${50+Math.random()*50},0,0)`});
    }
}
generateCity();

function drawCity() {
    // Desenha prédios grandes
    buildings.forEach(b => {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x,b.y,b.w,b.h);
        ctx.fillStyle="darkgray";
        ctx.fillRect(b.x,b.y,b.w,5); // telhado simples
    });

    // Ruas
    ctx.fillStyle="gray";
    ctx.fillRect(0, canvas.height-50, canvas.width, 50);

    // Desenha casas
    houses.forEach(h=>{
        ctx.fillStyle = h.color;
        ctx.fillRect(h.x,h.y,h.w,h.h);
        ctx.fillStyle = h.roofColor;
        ctx.beginPath();
        ctx.moveTo(h.x,h.y);
        ctx.lineTo(h.x+h.w/2,h.y-h.h/2);
        ctx.lineTo(h.x+h.w,h.y);
        ctx.closePath();
        ctx.fill();

        // Janelas
        ctx.fillStyle="yellow";
        const winSize = 5;
        ctx.fillRect(h.x+5,h.y+10,winSize,winSize);
        ctx.fillRect(h.x+h.w-10,h.y+10,winSize,winSize);
    });
}

// Controles
let keys = {};
document.addEventListener('keydown', e => keys[e.key.toLowerCase()]=true);
document.addEventListener('keyup', e => keys[e.key.toLowerCase()]=false);

canvas.addEventListener('click', e=>{
    const now = Date.now();
    const weapon = weapons[currentWeapon];
    if(now - lastShot < weapon.cooldown) return;
    lastShot = now;
    const rect = canvas.getBoundingClientRect();
    bullets.push({ x:player.x+player.size/2, y:player.y+player.size/2, targetX:e.clientX-rect.left, targetY:e.clientY-rect.top, size:weapon.size, color:"#ff0", damage:weapon.damage, speed:weapon.speed });
});

document.addEventListener('keydown', e=>{
    if(e.key.toLowerCase()==='e'){ peeShots.push({ x:player.x+player.size/2, y:player.y+player.size/2, dx:Math.random()*2-1, dy:-5, size:8 }); }
    if(e.key==='1') currentWeapon='pistol';
    if(e.key==='2') currentWeapon='machine';
    if(e.key==='3') currentWeapon='bazooka';
    if(e.key.toLowerCase()==='v') infiniteLife=!infiniteLife;
});

function rectCollision(a,b){ return a.x<a.x+b.size && a.x+a.size>b.x && a.y<b.y+b.size && a.y+a.size>b.y; }

let score=0;
function updateHUD(){ document.getElementById("life").innerText = infiniteLife?"∞":Math.floor(player.life); document.getElementById("score").innerText=Math.min(score,maxScore); }

function resetGame(){
    player.x=400; player.y=300; player.life=100;
    bullets=[]; peeShots=[]; enemies=[]; bosses=[]; score=0;
    for(let i=0;i<maxEnemies;i++) spawnEnemy();
    generateCity();
}

// Spawn bosses
function checkBossSpawn(){
    for(let pts of bossSpawnPoints){
        if(score >= pts && !bosses.some(b=>b.spawnScore === pts)){
            bosses.push({x:Math.random()*(canvas.width-bossSize), y:Math.random()*(canvas.height-bossSize), size:bossSize, color:"#800080", speed:0.3, life:100, spawnScore: pts});
        }
    }
}

// Movimento jogador
function movePlayer(){
    if(keys['w'] && player.y>0) player.y-=player.speed;
    if(keys['s'] && player.y<canvas.height-player.size) player.y+=player.speed;
    if(keys['a'] && player.x>0) player.x-=player.speed;
    if(keys['d'] && player.x<canvas.width-player.size) player.x+=player.speed;
}

// Mini-mapa
function drawMiniMap(){
    const mapSize=150;
    const scaleX=mapSize/canvas.width;
    const scaleY=mapSize/canvas.height;
    ctx.fillStyle="rgba(0,0,0,0.5)";
    ctx.fillRect(canvas.width-mapSize-10,10,mapSize,mapSize);

    ctx.fillStyle="lime";
    ctx.fillRect(canvas.width-mapSize-10 + player.x*scaleX -2,10+player.y*scaleY-2,4,4);

    enemies.forEach(e=>{
        ctx.fillStyle=e.color;
        ctx.fillRect(canvas.width-mapSize-10 + e.x*scaleX -2, 10+e.y*scaleY -2,4,4);
    });

    bosses.forEach(b=>{
        ctx.fillStyle=b.color;
        ctx.fillRect(canvas.width-mapSize-10 + b.x*scaleX -3,10+b.y*scaleY -3,6,6);
    });
}

// Loop do jogo
function gameLoop(){
    if(!gameRunning) return;

    ctx.clearRect(0,0,canvas.width,canvas.height);

    drawCity();
    movePlayer();

    ctx.fillStyle=player.color;
    ctx.fillRect(player.x,player.y,player.size,player.size);

    // Inimigos
    for(let e of enemies){
        if(!e.alive) continue;
        const dx=player.x-e.x, dy=player.y-e.y, dist=Math.sqrt(dx*dx+dy*dy);
        if(dist>0){ e.x+=dx/dist*e.speed; e.y+=dy/dist*e.speed; }
        if(rectCollision(e,player) && !infiniteLife) player.life-=0.5;
        ctx.fillStyle=e.color;
        ctx.fillRect(e.x,e.y,e.size,e.size);
    }

    // Bosses
    checkBossSpawn();
    for(let i=bosses.length-1;i>=0;i--){
        const b=bosses[i];
        const dx=player.x-b.x, dy=player.y-b.y, dist=Math.sqrt(dx*dx+dy*dy);
        if(dist>0){ b.x+=dx/dist*b.speed; b.y+=dy/dist*b.speed; }
        if(rectCollision(b,player) && !infiniteLife) player.life-=1;
        ctx.fillStyle=b.color;
        ctx.fillRect(b.x,b.y,b.size,b.size);
        if(b.life <=0){ bosses.splice(i,1); score+=50; }
    }

    // Balas
    for(let i=bullets.length-1;i>=0;i--){
        const b=bullets[i];
        const dx=b.targetX-b.x, dy=b.targetY-b.y, dist=Math.sqrt(dx*dx+dy*dy);
        if(dist>0){ b.x+=dx/dist*b.speed; b.y+=dy/dist*b.speed; }
        else{ bullets.splice(i,1); continue; }

        for(let e of enemies){
            if(e.alive && rectCollision(b,e)){
                e.alive=false; bullets.splice(i,1); score+=10;
                setTimeout(()=>{ e.x=Math.random()*(canvas.width-20); e.y=Math.random()*(canvas.height-20); e.alive=true; },3000);
                break;
            }
        }

        for(let j=bosses.length-1;j>=0;j--){
            const bo=bosses[j];
            if(rectCollision(b,bo)){ bo.life-=b.damage; bullets.splice(i,1); break; }
        }

        ctx.fillStyle=b.color;
        ctx.fillRect(b.x-2.5,b.y-2.5,b.size,b.size);
    }

    // Jato de mijar
    for(let i=peeShots.length-1;i>=0;i--){
        const p=peeShots[i];
        p.x+=p.dx; p.y+=p.dy;

        for(let e of enemies){
            if(e.alive && rectCollision({x:p.x,y:p.y,size:p.size},{x:e.x,y:e.y,size:e.size})){
                e.alive=false; peeShots.splice(i,1); score+=10;
                setTimeout(()=>{ e.x=Math.random()*(canvas.width-20); e.y=Math.random()*(canvas.height-20); e.alive=true; },3000);
                break;
            }
        }

        for(let j=bosses.length-1;j>=0;j--){
            const bo=bosses[j];
            if(rectCollision({x:p.x,y:p.y,size:p.size},bo)){ bo.life-=10; peeShots.splice(i,1); break; }
        }

        if(p.y<0||p.x<0||p.x>canvas.width) peeShots.splice(i,1);
        else{ ctx.fillStyle=peeColor; ctx.fillRect(p.x,p.y,p.size,p.size); }
    }

    drawMiniMap();

    if((!infiniteLife && player.life<=0) || score>=maxScore){
        if(score>highscore) highscore=score;
        highscoreEl.innerText=highscore;
        menu.style.display="flex"; hud.style.display="none";
        gameRunning=false;
        resetGame();
        return;
    }

    updateHUD();
    requestAnimationFrame(gameLoop);
}

// Botão iniciar
startBtn.addEventListener("click",()=>{
    menu.style.display="none";
    hud.style.display="block";
    gameRunning=true;
    bgMusic.play();
    gameLoop();
});
