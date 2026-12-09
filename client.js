const socket = io();
const $ = id => document.getElementById(id);
const COLORS = ["#ef5b68", "#4389ee", "#29ae79", "#a56be8"];
const DICE = ["⚀","⚁","⚂","⚃","⚄","⚅"];
const LADDERS = [[3,22],[8,30],[28,55],[50,70],[71,91],[80,99]];
const SNAKES = [[17,7],[34,12],[48,26],[64,42],[88,67],[95,75],[98,79]];
let myId = null, roomState = null, toastTimer = null;

socket.on("connect", () => { myId = socket.id; });
socket.on("room:joined", ({code}) => {
  $("home").classList.add("hidden");
  $("lobby").classList.remove("hidden");
  $("game").classList.add("hidden");
  $("lobbyCode").textContent = code;
  $("gameRoomCode").textContent = code;
});
socket.on("room:update", state => {
  roomState = state;
  if (state.started) {
    $("home").classList.add("hidden");
    $("lobby").classList.add("hidden");
    $("game").classList.remove("hidden");
    renderGame(state);
  } else {
    $("home").classList.add("hidden");
    $("game").classList.add("hidden");
    $("lobby").classList.remove("hidden");
    renderLobby(state);
  }
});
socket.on("app:error", message => {
  const target = $("lobby").classList.contains("hidden") ? $("homeError") : $("lobbyError");
  target.textContent = message;
});
function showToast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}
function username() { return $("username").value.trim().slice(0,18) || "Player"; }
$("createRoom").addEventListener("click", () => {
  $("homeError").textContent = "";
  socket.emit("room:create", {name:username()});
});
$("joinRoom").addEventListener("click", () => {
  $("homeError").textContent = "";
  const code = $("roomCode").value.trim().toUpperCase();
  if (!code) { $("homeError").textContent = "Enter a room code first."; return; }
  socket.emit("room:join", {code, name:username()});
});
$("roomCode").addEventListener("input", e => e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6));
$("startGame").addEventListener("click", () => socket.emit("game:start"));
$("roll").addEventListener("click", () => socket.emit("game:roll"));
$("leaveRoom").addEventListener("click", leaveRoom);
$("backLobby").addEventListener("click", leaveRoom);
function leaveRoom() {
  socket.emit("room:leave");
  roomState = null;
  $("lobby").classList.add("hidden"); $("game").classList.add("hidden"); $("home").classList.remove("hidden");
  $("homeError").textContent = ""; $("lobbyError").textContent = "";
}
async function copyRoomCode() {
  const code = roomState?.code || $("lobbyCode").textContent;
  try { await navigator.clipboard.writeText(code); showToast("Room code copied!"); }
  catch { showToast("Your room code is " + code); }
}
$("copyCode").addEventListener("click", copyRoomCode);
$("copyGameCode").addEventListener("click", copyRoomCode);

function renderLobby(state) {
  $("lobbyCode").textContent = state.code;
  $("lobbyCount").textContent = `${state.players.length} / 4 players`;
  $("startGame").disabled = state.hostId !== myId || state.players.length < 2;
  $("startGame").textContent = state.hostId === myId ? "Start game" : "Waiting for host...";
  $("lobbyPlayers").innerHTML = "";
  state.players.forEach((p,i) => {
    const row = document.createElement("div"); row.className = "player-row";
    const ident = document.createElement("div"); ident.className = "player-ident";
    const dot = document.createElement("i"); dot.className = "player-dot"; dot.style.background = p.color;
    const name = document.createElement("span"); name.textContent = p.name + (p.id === myId ? " (you)" : "");
    ident.append(dot,name); row.append(ident);
    if (p.id === state.hostId) { const tag=document.createElement("span");tag.className="host-tag";tag.textContent="HOST";row.append(tag); }
    $("lobbyPlayers").append(row);
  });
}
function cellFor(n) {
  const row = Math.floor((n-1)/10), offset=(n-1)%10;
  const col = row%2===0 ? offset : 9-offset;
  return {gridRow:10-row,gridColumn:col+1};
}
function point(n) {
  const p=cellFor(n); return {x:(p.gridColumn-.5)*10,y:(p.gridRow-.5)*10};
}
function buildBoard() {
  const board=$("board"); board.innerHTML="";
  for(let n=1;n<=100;n++) {
    const p=cellFor(n), tile=document.createElement("div");
    tile.className="tile"+(n===1?" start":"")+(n===100?" finish":"");
    tile.style.gridRow=p.gridRow;tile.style.gridColumn=p.gridColumn;
    const num=document.createElement("span");num.className="tile-number";num.textContent=n;tile.append(num);
    const tokens=document.createElement("div");tokens.className="tokens";tokens.id="tokens-"+n;tile.append(tokens);
    board.append(tile);
  }
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.id="routes";svg.setAttribute("viewBox","0 0 100 100");svg.setAttribute("preserveAspectRatio","none");
  function line(a,b,color,width) {
    const A=point(a),B=point(b),el=document.createElementNS(svg.namespaceURI,"line");
    el.setAttribute("x1",A.x);el.setAttribute("y1",A.y);el.setAttribute("x2",B.x);el.setAttribute("y2",B.y);
    el.setAttribute("stroke",color);el.setAttribute("stroke-width",width);el.setAttribute("stroke-linecap","round");svg.append(el);
  }
  LADDERS.forEach(([a,b])=>{
    const A=point(a),B=point(b),dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy),px=-dy/len*1.2,py=dx/len*1.2;
    line(a,b,"#8b572b",.7);
    for(let i=1;i<Math.max(4,Math.floor(len/5));i++){
      const t=i/Math.max(4,Math.floor(len/5)),el=document.createElementNS(svg.namespaceURI,"line"),x=A.x+dx*t,y=A.y+dy*t;
      el.setAttribute("x1",x+px);el.setAttribute("y1",y+py);el.setAttribute("x2",x-px);el.setAttribute("y2",y-py);
      el.setAttribute("stroke","#f4c27a");el.setAttribute("stroke-width",".5");el.setAttribute("stroke-linecap","round");svg.append(el);
    }
  });
  SNAKES.forEach(([a,b],i)=>{
    const A=point(a),B=point(b),mx=(A.x+B.x)/2+(i%2?7:-7),my=(A.y+B.y)/2;
    const path=document.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d",`M ${A.x} ${A.y} Q ${mx} ${my} ${B.x} ${B.y}`);
    path.setAttribute("fill","none");path.setAttribute("stroke","#239b62");path.setAttribute("stroke-width","2.4");path.setAttribute("stroke-linecap","round");svg.append(path);
    const head=document.createElementNS(svg.namespaceURI,"circle");head.setAttribute("cx",A.x);head.setAttribute("cy",A.y);head.setAttribute("r","2");head.setAttribute("fill","#14784a");head.setAttribute("stroke","#b7f4c9");head.setAttribute("stroke-width",".5");svg.append(head);
  });
  board.append(svg);
}
function renderGame(state) {
  if (!$("board").children.length) buildBoard();
  $("gameRoomCode").textContent=state.code;
  $("turnName").textContent=state.gameOver?"Game over":state.players[state.turn]?.name || "Waiting";
  $("gameStatus").textContent=state.status;
  $("dice").textContent=state.lastRoll?DICE[state.lastRoll.value-1]:"🎲";
  $("roll").disabled=state.gameOver || state.players[state.turn]?.id!==myId;
  $("roll").textContent=state.players[state.turn]?.id===myId?"Roll dice":"Waiting for turn";
  document.querySelectorAll(".tokens").forEach(el=>el.innerHTML="");
  state.players.forEach(p=>{
    const spot=$("tokens-"+p.position); if(!spot)return;
    const token=document.createElement("span");token.className="token";token.style.background=p.color;token.title=p.name;spot.append(token);
  });
  $("gamePlayers").innerHTML="";
  state.players.forEach((p,i)=>{
    const row=document.createElement("div");row.className="player-row";
    const ident=document.createElement("div");ident.className="player-ident";
    const dot=document.createElement("i");dot.className="player-dot";dot.style.background=p.color;
    const name=document.createElement("span");name.textContent=p.name+(p.id===myId?" (you)":"");
    ident.append(dot,name);row.append(ident);
    const pos=document.createElement("b");pos.textContent="Tile "+p.position;row.append(pos);
    if(i===state.turn&&!state.gameOver)row.style.outline="2px solid #8a7df0";
    $("gamePlayers").append(row);
  });
}
