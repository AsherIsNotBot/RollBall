import { WebSocket, WebSocketServer } from "ws";

const PORT = 8080;
const rooms= new Map();
const wss = new WebSocketServer({port : PORT});

function send(ws,obj) {
    if(ws && ws.readyState === 1)
        ws.send(JSON.stringify(obj));
}

function newRoomCode() {
    let code='';
    while(true){
        code='';
        for(let i=0;i<4;i++){
            code+=(Math.floor(Math.random()*10)%10).toString();
        }
        if(!rooms.has(code))
            break;
    }
    return code;
}

wss.on('connection',(ws) => {
    ws.on('message',(raw) => {
        let msg;
        try {
            msg=JSON.parse(raw.toString());
        }
        catch{
            return ;
        }
        if(msg.type === 'create') {
            const code =newRoomCode();
            ws.roomCode = code;
            ws.role='host';
            rooms.set(code,{host: ws,guest: null});
            send(ws,{type: 'created',room: code , role: 'host'});
        }
        else if(msg.type === 'join') {
            const room = rooms.get(msg.room);
            if(!room){
                send(ws,{type: 'error',reason: 'room_not_found'});
            }
            else if(room.guest !== null){
                send(ws,{type: 'error',reason: 'room_full'});
            }
            else{
                room.guest=ws;
                ws.roomCode=msg.room;
                ws.role='guest';
                send(ws,{type: 'joined',room: msg.room, role:'guest'});
                send(room.host,{type:'peerJoined'});
            }
        }
        else{
            const room=rooms.get(ws.roomCode);
            if(!room){
                send(ws,{type: 'error', reason: 'not_in_room'});
            }
            else{
                const peer = (ws.role === 'host' ? room.guest : room.host);
                if(peer)
                    send(peer,msg);
            }
        }
    });
    ws.on('close',()=> {
        const room = rooms.get(ws.roomCode);
        if(!room)
            return ;
        if(ws.role === 'host'){
            send(room.guest,{type: 'peerLeft'});
            rooms.delete(ws.roomCode);
        }
        else{
            room.guest=null;
            send(room.host,{type: 'peerLeft'});
        }
    });
});
console.log(`ws server listening on ws://localhost:${PORT}`);