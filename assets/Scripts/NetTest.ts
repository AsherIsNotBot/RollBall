import { _decorator, Component, EventKeyboard, Input, input, KeyCode } from 'cc';
import { net } from './NetClient';
const { ccclass, property } = _decorator;

@ccclass('NetTest')
export class NetTest extends Component {
    @property
    serverUrl: string = 'ws://192.168.8.113:8080';

    private onCreated = (msg: any) => console.log('[net] created, 房间码',msg.room);
    private onJoined = (msg: any) => console.log('[net] joined, 房间码',msg.room);
    private onPeerJoined = () => console.log('[net] one peer join');
    private onPeerLeft = () => console.log('[net] one peer left');
    private onError = (msg: any) => console.log('[net] error',msg.reason);
    private onHello = (msg: any) => console.log('[net] Hello text, ',msg.text);

    start() {
        net.on('created',this.onCreated);
        net.on('joined',this.onJoined);
        net.on('peerJoined',this.onPeerJoined);
        net.on('peerLeft',this.onPeerLeft);
        net.on('error',this.onError);
        net.on('hello',this.onHello);
        input.on(Input.EventType.KEY_DOWN,this.onKeyDown,this);
    }
    async onKeyDown(e:EventKeyboard) {
        if(e.keyCode === KeyCode.DIGIT_1) {
            await net.connect(this.serverUrl);
            net.send('create');
        }
        else if(e.keyCode === KeyCode.DIGIT_2) {
            const room = prompt('enter room code');
            if(room) {
                if(!net.connected)
                    await net.connect(this.serverUrl);
                net.send('join',{room});
            }
        }
        else if(e.keyCode === KeyCode.DIGIT_3) {
            const text = prompt('enter message');
            if(text)
                net.send('hello',{text});
        }
    }
    
    protected onDestroy(): void {
        net.off('created',this.onCreated);
        net.off('joined',this.onJoined);
        net.off('peerJoined',this.onPeerJoined);
        net.off('peerLeft',this.onPeerLeft);
        net.off('error',this.onError);
        net.off('hello',this.onHello);
        input.off(Input.EventType.KEY_DOWN,this.onKeyDown,this);
    }

}


