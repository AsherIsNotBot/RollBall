import { WebSocket } from "ws";
import readline from 'node:readline'

const [url, action, room] = process.argv.slice(2);
const ws = new WebSocket(url);

ws.onopen = () => {
    if(action === 'create'){
        ws.send(JSON.stringify({type:'create'}));
    }
    else{
        ws.send(JSON.stringify({type:'join',room}));
    }
}
ws.onmessage = (e) => {
    console.log('[recv]',e.data);
}

const rl = readline.createInterface({input: process.stdin});
rl.on('line',(line) => {
    ws.send(JSON.stringify({type: 'hello',text: line}));
});

ws.onclose = () => {
    console.log('connetion is closing');
    process.exit(0);
}