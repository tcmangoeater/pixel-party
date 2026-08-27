const home = document.querySelector('#home');
const gameView = document.querySelector('#game');
const shopView = document.querySelector('#shop');
const stage = document.querySelector('#game-stage');
const controls = document.querySelector('#game-controls');
const scoreEl = document.querySelector('#score');
let cleanup = () => {};
const POINTS_KEY='pixelPartyPoints';
let partyPoints;
try{partyPoints={snake:0,tetris:0,breakout:0,...JSON.parse(localStorage.getItem(POINTS_KEY)||'{}')}}catch{partyPoints={snake:0,tetris:0,breakout:0}}
const REVIVES_KEY='pixelPartyRevives';
let revives;
try{revives={snake:0,tetris:0,breakout:0,...JSON.parse(localStorage.getItem(REVIVES_KEY)||'{}')}}catch{revives={snake:0,tetris:0,breakout:0}}
const formatPoints=n=>Number.isInteger(n)?String(n):n.toFixed(1);
const totalPoints=()=>['snake','tetris','breakout'].reduce((sum,g)=>sum+(Number(partyPoints[g])||0),0)-(Number(partyPoints.spent)||0);
function updatePointsDisplay(){document.querySelector('#points-total').textContent=formatPoints(totalPoints());document.querySelectorAll('[data-buy-revive]').forEach(b=>b.disabled=totalPoints()<10)}
function awardPoints(game,amount){partyPoints[game]=(Number(partyPoints[game])||0)+amount;localStorage.setItem(POINTS_KEY,JSON.stringify(partyPoints));updatePointsDisplay()}
function updateRevives(){document.querySelectorAll('[data-revive-count]').forEach(el=>el.textContent=revives[el.dataset.reviveCount]||0)}
function buyRevive(game){const message=document.querySelector('#shop-message');if(totalPoints()<10){message.textContent='You need 10 points to buy a revive.';return}partyPoints.spent=(Number(partyPoints.spent)||0)+10;revives[game]=(Number(revives[game])||0)+1;localStorage.setItem(POINTS_KEY,JSON.stringify(partyPoints));localStorage.setItem(REVIVES_KEY,JSON.stringify(revives));updatePointsDisplay();updateRevives();message.textContent='Revive purchased! It is ready for your next game over.'}
function useRevive(game){if(!revives[game])return false;revives[game]--;localStorage.setItem(REVIVES_KEY,JSON.stringify(revives));updateRevives();return true}
updatePointsDisplay();
updateRevives();

const games = {
  tetris: { number:'01', title:'Tetris', label:'SCORE', start:startTetris },
  snake: { number:'02', title:'Snake', label:'SCORE', start:startSnake },
  breakout: { number:'03', title:'Block Breaker', label:'SCORE', start:startBreakout }
};

function showHome(){ cleanup(); home.classList.add('active'); gameView.classList.remove('active'); shopView.classList.remove('active'); history.replaceState(null,'','#home'); scrollTo(0,0); }
function showShop(){cleanup();home.classList.remove('active');gameView.classList.remove('active');shopView.classList.add('active');document.querySelector('#shop-message').textContent='';updatePointsDisplay();updateRevives();history.replaceState(null,'','#shop');scrollTo(0,0)}
function openGame(name){ cleanup(); const g=games[name]; home.classList.remove('active'); shopView.classList.remove('active'); gameView.classList.add('active'); document.querySelector('.game-shell').classList.toggle('snake-mode',name==='snake'); document.querySelector('#game-kicker').textContent=`GAME ${g.number}`; document.querySelector('#game-title').textContent=g.title; document.querySelector('#score-label').textContent=g.label; scoreEl.textContent='000'; stage.innerHTML=''; controls.innerHTML=''; history.replaceState(null,'',`#${name}`); g.start(); scrollTo(0,0); }
document.querySelectorAll('[data-home]').forEach(b=>b.onclick=showHome);
document.querySelectorAll('[data-game]').forEach(card=>{ card.onclick=()=>openGame(card.dataset.game); card.onkeydown=e=>{if(e.key==='Enter')openGame(card.dataset.game)} });
document.querySelector('.random-game').onclick=()=>openGame(['tetris','snake','breakout'][Math.floor(Math.random()*3)]);
document.querySelector('.shop-button').onclick=showShop;
document.querySelectorAll('[data-buy-revive]').forEach(b=>b.onclick=()=>buyRevive(b.dataset.buyRevive));
const button = (label,fn) => { const b=document.createElement('button'); b.className='action-btn'; b.textContent=label; b.onclick=fn; return b; };
const setScore = n => scoreEl.textContent=String(n).padStart(3,'0');
function endOverlay(title,text,retry,reviveGame,onRevive){ const o=document.createElement('div');o.className='overlay';o.innerHTML=`<h3>${title}</h3><p>${text}</p>`;if(reviveGame&&revives[reviveGame]>0){const reviveButton=button(`USE REVIVE (${revives[reviveGame]})`,()=>{if(useRevive(reviveGame))onRevive()});reviveButton.classList.add('revive-btn');o.append(reviveButton)}o.append(button('PLAY AGAIN',retry));stage.append(o); }

function startTetris(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');stage.append(canvas);canvas.width=700;canvas.height=520;
  const COLS=10,ROWS=20,CELL=24,OX=230,OY=20,colors=['','#25d3b2','#ffcf32','#7158e8','#ff654f','#17a8e5','#48d39c','#f27bc1'];
  const shapes=[[[1,1,1,1]],[[2,2],[2,2]],[[0,3,0],[3,3,3]],[[4,0,0],[4,4,4]],[[0,0,5],[5,5,5]],[[0,6,6],[6,6,0]],[[7,7,0],[0,7,7]]];
  let board,piece,nextPiece,score,timer,running;
  function freshPiece(){const shape=shapes[Math.floor(Math.random()*shapes.length)].map(r=>[...r]);return{x:Math.floor((COLS-shape[0].length)/2),y:0,shape}}
  function reset(){clearInterval(timer);board=Array.from({length:ROWS},()=>Array(COLS).fill(0));piece=freshPiece();nextPiece=freshPiece();score=0;running=true;setScore(0);stage.querySelector('.overlay')?.remove();draw();timer=setInterval(drop,500)}
  function collide(p=piece){return p.shape.some((row,y)=>row.some((v,x)=>v&&(p.x+x<0||p.x+x>=COLS||p.y+y>=ROWS||(p.y+y>=0&&board[p.y+y][p.x+x]))))}
  function reviveRun(){stage.querySelector('.overlay')?.remove();for(let y=0;y<5;y++)board[y]=Array(COLS).fill(0);piece=freshPiece();nextPiece=freshPiece();running=true;draw();timer=setInterval(drop,500)}
  function merge(){piece.shape.forEach((r,y)=>r.forEach((v,x)=>{if(v)board[piece.y+y][piece.x+x]=v}));let lines=0;for(let y=ROWS-1;y>=0;y--){if(board[y].every(Boolean)){board.splice(y,1);board.unshift(Array(COLS).fill(0));lines++;y++}}if(lines){score+=100*lines*lines;setScore(score);awardPoints('tetris',lines*2)}piece=nextPiece;piece.x=Math.floor((COLS-piece.shape[0].length)/2);piece.y=0;nextPiece=freshPiece();if(collide()){running=false;clearInterval(timer);endOverlay('GAME OVER',`FINAL SCORE: ${score}`,reset,'tetris',reviveRun)}}
  function drop(){piece.y++;if(collide()){piece.y--;merge()}draw()}
  function rotate(){const old=piece.shape;piece.shape=old[0].map((_,i)=>old.map(r=>r[i]).reverse());if(collide())piece.shape=old;draw()}
  function move(dx){piece.x+=dx;if(collide())piece.x-=dx;draw()}
  function hardDrop(){while(!collide()){piece.y++}piece.y--;merge();draw()}
  function block(x,y,v){ctx.fillStyle=colors[v];ctx.fillRect(OX+x*CELL+1,OY+y*CELL+1,CELL-2,CELL-2);ctx.strokeStyle='rgba(255,255,255,.3)';ctx.strokeRect(OX+x*CELL+3,OY+y*CELL+3,CELL-6,CELL-6)}
  function draw(){ctx.fillStyle='#0b1526';ctx.fillRect(0,0,700,520);ctx.fillStyle='#102746';ctx.fillRect(OX-5,OY-5,COLS*CELL+10,ROWS*CELL+10);board.forEach((r,y)=>r.forEach((v,x)=>{if(v)block(x,y,v)}));piece.shape.forEach((r,y)=>r.forEach((v,x)=>{if(v)block(piece.x+x,piece.y+y,v)}));ctx.fillStyle='#d7e4f4';ctx.font='800 14px Nunito';ctx.fillText('NEXT BLOCK',42,62);ctx.fillStyle='#102746';ctx.fillRect(35,80,155,125);const previewCell=26,previewW=nextPiece.shape[0].length*previewCell,previewH=nextPiece.shape.length*previewCell,previewX=35+(155-previewW)/2,previewY=80+(125-previewH)/2;nextPiece.shape.forEach((r,y)=>r.forEach((v,x)=>{if(v){ctx.fillStyle=colors[v];ctx.fillRect(previewX+x*previewCell+1,previewY+y*previewCell+1,previewCell-2,previewCell-2);ctx.strokeStyle='rgba(255,255,255,.35)';ctx.strokeRect(previewX+x*previewCell+3,previewY+y*previewCell+3,previewCell-6,previewCell-6)}}));ctx.fillStyle='#6f829d';ctx.font='11px DM Mono';ctx.fillText('CLEAR LINES TO SCORE',37,230)}
  const key=e=>{if(!running)return;if(e.key==='ArrowLeft')move(-1);else if(e.key==='ArrowRight')move(1);else if(e.key==='ArrowDown')drop();else if(e.key==='ArrowUp')rotate();else if(e.code==='Space')hardDrop();else return;e.preventDefault()};addEventListener('keydown',key);controls.innerHTML='<span>← → MOVE · ↑ ROTATE · ↓ DROP · SPACE SLAM</span>';controls.append(button('RESTART',reset));reset();cleanup=()=>{clearInterval(timer);removeEventListener('keydown',key)};
}

function startSnake(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'); canvas.className='snake-canvas';stage.append(canvas); const size=24,COLS=18,ROWS=13,STEP=165; let snake,previousSnake,dir,food,score,timer,raf,running,turnLocked,animStart;
  function spawnFood(){const free=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){if(!snake.some(p=>p.x===x&&p.y===y))free.push({x,y})}return free.length?free[Math.floor(Math.random()*free.length)]:null}
  const reset=()=>{clearInterval(timer);cancelAnimationFrame(raf);canvas.width=COLS*size;canvas.height=ROWS*size;snake=[{x:6,y:6},{x:5,y:6},{x:4,y:6}];previousSnake=snake.map(p=>({...p}));dir={x:1,y:0};food={x:13,y:6};score=0;running=true;turnLocked=false;animStart=performance.now();setScore(0);stage.querySelector('.overlay')?.remove();timer=setInterval(tick,STEP);raf=requestAnimationFrame(frame)};
  function reviveRun(){stage.querySelector('.overlay')?.remove();const savedLength=snake.length,path=[];for(let y=0;y<ROWS;y++){if(y%2===0){for(let x=0;x<COLS;x++)path.push({x,y})}else{for(let x=COLS-1;x>=0;x--)path.push({x,y})}}const headIndex=Math.min(savedLength-1,path.length-2);snake=Array.from({length:savedLength},(_,i)=>({...path[headIndex-i]}));const next=path[headIndex+1];dir={x:next.x-snake[0].x,y:next.y-snake[0].y};previousSnake=snake.map(p=>({...p}));turnLocked=false;food=spawnFood();running=true;animStart=performance.now();timer=setInterval(tick,STEP);raf=requestAnimationFrame(frame)}
  function tick(){previousSnake=snake.map(p=>({...p}));let h={x:snake[0].x+dir.x,y:snake[0].y+dir.y};if(h.x<0||h.x>=COLS||h.y<0||h.y>=ROWS||snake.some(p=>p.x===h.x&&p.y===h.y)){running=false;clearInterval(timer);cancelAnimationFrame(raf);draw(1);endOverlay('BONK!',`FINAL SCORE: ${score}`,reset,'snake',reviveRun);return}snake.unshift(h);if(h.x===food.x&&h.y===food.y){score+=10;setScore(score);awardPoints('snake',1);food=spawnFood();if(!food){running=false;clearInterval(timer);cancelAnimationFrame(raf);draw(1);endOverlay('YOU WIN!',`PERFECT SCORE: ${score}`,reset);return}}else snake.pop();turnLocked=false;animStart=performance.now()}
  function frame(now){draw(Math.min(1,(now-animStart)/STEP));if(running)raf=requestAnimationFrame(frame)}
  function draw(progress=1){ctx.fillStyle='#17131f';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#ff6b51';snake.forEach((p,i)=>{const old=previousSnake[i]||previousSnake[previousSnake.length-1]||p,x=old.x+(p.x-old.x)*progress,y=old.y+(p.y-old.y)*progress;ctx.fillRect(x*size+1,y*size+1,size-2,size-2);if(i===0){ctx.fillStyle='#f4eedf';ctx.fillRect(x*size+15,y*size+7,4,4);ctx.fillStyle='#ff6b51'}});if(food){ctx.fillStyle='#f8c94c';ctx.fillRect(food.x*size+2,food.y*size+2,size-4,size-4)}}
  const key=e=>{const m={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};if(m[e.key]&&running){e.preventDefault();if(turnLocked)return;const [x,y]=m[e.key];if(x!==-dir.x||y!==-dir.y){dir={x,y};turnLocked=true}}};addEventListener('keydown',key);controls.innerHTML='<span>ARROW KEYS / WASD TO MOVE</span>';controls.append(button('RESTART',reset));reset();cleanup=()=>{clearInterval(timer);cancelAnimationFrame(raf);removeEventListener('keydown',key)};
}

function startMemory(){
  let first=null,second=null,locked=false,moves=0,matched=0; const icons=['★','●','▲','✿','◆','☻','♥','♜'];
  function reset(){stage.innerHTML='';moves=matched=0;first=second=null;locked=false;setScore(0);const board=document.createElement('div');board.className='memory-board';[...icons,...icons].sort(()=>Math.random()-.5).forEach(icon=>{const c=document.createElement('button');c.className='memory-card';c.textContent=icon;c.onclick=()=>flip(c);board.append(c)});stage.append(board)}
  function flip(c){if(locked||c===first||c.classList.contains('matched'))return;c.classList.add('flipped');if(!first){first=c;return}second=c;moves++;setScore(moves);if(first.textContent===second.textContent){first.classList.add('matched');second.classList.add('matched');first=second=null;matched+=2;if(matched===16)setTimeout(()=>endOverlay('MATCHED!',`${moves} MOVES — NICE MEMORY`,reset),350)}else{locked=true;setTimeout(()=>{first.classList.remove('flipped');second.classList.remove('flipped');first=second=null;locked=false},650)}}
  controls.innerHTML='<span>FLIP TWO CARDS TO FIND A PAIR</span>';controls.append(button('SHUFFLE',reset));reset();cleanup=()=>{};
}

function startBreakout(){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');stage.append(canvas);let ball,paddle,bricks,score,raf,running;
  function begin(){stage.querySelector('.overlay')?.remove();running=true;loop()}
  function reset(waitForStart=false){cancelAnimationFrame(raf);canvas.width=700;canvas.height=520;ball={x:350,y:400,dx:3.6,dy:-3.6,r:8};paddle={x:300,w:100};bricks=[];for(let r=0;r<5;r++)for(let c=0;c<9;c++)bricks.push({x:27+c*73,y:45+r*33,w:62,h:22,on:true,r});score=0;running=false;setScore(0);stage.querySelector('.overlay')?.remove();draw();if(waitForStart){const o=document.createElement('div');o.className='overlay';o.innerHTML='<h3>READY?</h3><p>BREAK EVERY BLOCK</p>';o.append(button('START GAME',begin));stage.append(o)}else begin()}
  function loop(){update();draw();if(running)raf=requestAnimationFrame(loop)}
  function reviveRun(){stage.querySelector('.overlay')?.remove();ball={x:350,y:400,dx:3.6,dy:-3.6,r:8};paddle.x=300;running=true;loop()}
  function update(){ball.x+=ball.dx;ball.y+=ball.dy;if(ball.x<ball.r||ball.x>700-ball.r)ball.dx*=-1;if(ball.y<ball.r)ball.dy*=-1;if(ball.y>520){running=false;endOverlay('GAME OVER',`FINAL SCORE: ${score}`,()=>reset(false),'breakout',reviveRun);return}if(ball.y>465&&ball.y<490&&ball.x>paddle.x&&ball.x<paddle.x+paddle.w){ball.dy=-Math.abs(ball.dy);ball.dx+=(ball.x-(paddle.x+paddle.w/2))*.025}bricks.forEach(b=>{if(b.on&&ball.x>b.x&&ball.x<b.x+b.w&&ball.y>b.y&&ball.y<b.y+b.h){b.on=false;ball.dy*=-1;score+=10;setScore(score);awardPoints('breakout',.5)}});if(bricks.every(b=>!b.on)){running=false;endOverlay('YOU WIN!',`PERFECT CLEAR — ${score}`,()=>reset(false))}}
  function draw(){ctx.fillStyle='#17131f';ctx.fillRect(0,0,700,520);const colors=['#ff6b51','#f8c94c','#58a9e8','#8fd4aa','#f4eedf'];bricks.forEach(b=>{if(b.on){ctx.fillStyle=colors[b.r];ctx.fillRect(b.x,b.y,b.w,b.h)}});ctx.fillStyle='#f4eedf';ctx.fillRect(paddle.x,480,paddle.w,11);ctx.fillStyle='#ff6b51';ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);ctx.fill()}
  function move(e){const rect=canvas.getBoundingClientRect();paddle.x=Math.max(0,Math.min(600,(e.clientX-rect.left)/rect.width*700-50))}function key(e){if(e.key==='ArrowLeft')paddle.x=Math.max(0,paddle.x-28);if(e.key==='ArrowRight')paddle.x=Math.min(600,paddle.x+28)}canvas.addEventListener('mousemove',move);addEventListener('keydown',key);controls.innerHTML='<span>MOUSE / ARROW KEYS TO MOVE</span>';controls.append(button('RESTART',()=>reset(true)));reset(true);cleanup=()=>{cancelAnimationFrame(raf);removeEventListener('keydown',key)};
}

const initial=location.hash.slice(1); if(games[initial])openGame(initial);else if(initial==='shop')showShop();
