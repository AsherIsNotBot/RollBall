type MsgHandler = (msg: any) => void ;

class NetClient {
    private ws: WebSocket = null;
    private handlers: Map<string,Set<MsgHandler> > = new Map();

    get connected(): boolean {
        return this.ws!==null && this.ws.readyState===WebSocket.OPEN;
    }
    connect(url: string): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if(this.ws)
                this.ws.close();
            const ws=new WebSocket(url);
            this.ws=ws;
            
            this.ws.onopen= () => resolve();
            this.ws.onerror= (e) => reject(e);
            this.ws.onclose= () => {
                console.log('connection closed');
                if(this.ws===ws)
                    this.ws=null;
            }
            ws.onmessage= (e) => {
                let msg: any;
                try {
                    msg = JSON.parse(e.data);
                }
                catch {
                    return;
                }
                const set = this.handlers.get(msg.type);
                if(set)
                    set.forEach((h) => h(msg));
            }
        });
    }

    send(type: string, payload: object = {}) {
        if(!this.connected){
            console.warn('send failure',type);
            return ;
        }
        this.ws.send(JSON.stringify({...payload,type}));
    }
    on(type: string , handler: MsgHandler) {
        let set = this.handlers.get(type);
        if(!set) {
            set = new Set<MsgHandler>();
            this.handlers.set(type, set);
        }
        set.add(handler);
    }
    off(type: string, handler: MsgHandler) {
        const set = this.handlers.get(type);
        if(set)
            set.delete(handler);
    }
}
export const net = new NetClient();