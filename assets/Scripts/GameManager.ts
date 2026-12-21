import { _decorator, Component, instantiate, Label, MeshRenderer, Node, Prefab, Vec3, tween, Camera, UIOpacity, RigidBody, Color, isValid } from 'cc';
import { BallController } from './BallController';
import { CameraFollow } from './CameraFollow';
import { GemType,GemController,GEM_COLORS } from './GemController';
import { net } from './NetClient';
const { ccclass, property } = _decorator;

export interface GemSpawn {x: number; z: number; type: GemType; }
export interface StartConfig {
    radius: number;
    balls: {x: number; y: number; z: number}[];
    gems: GemSpawn[];
}
const BALL_COLORS = [new Color(255,40,40,255), new Color(40,110,255,255)];
const SNAP_INTERVAL = 1 / 30;          // 房主发快照的间隔
const SNAP_DELAY = SNAP_INTERVAL * 2;  // 客机晚 2 个周期回放，保证手里总有前后两帧可插值
@ccclass('GameManager')
export class GameManager extends Component {

    @property(Prefab)
    public gemPrefab:Prefab=null;
    @property
    public GemCount:number=10;
    @property(Prefab)
    public startBall:Prefab=null;
    @property(Prefab)
    public CyclePlane:Prefab=null;
    @property(CameraFollow)
    public cameraFollow:CameraFollow=null;
    @property(Node)
    resultPanel:Node=null;
    @property(Label)
    resultlabel:Label=null;
    @property(Label)
    scoreLabel:Label=null;
    @property(Label)
    timeLabel:Label=null;
    @property
    timeLimit:number=60;
    @property(Prefab)
    popupPrefab:Prefab=null;
    @property(Node)
    canvas:Node=null;
    @property(Camera)
    mainCamera:Camera=null;

    private balls: Node[]=[];
    private Plane:Node=null;
    private role: 'host' | 'guest' =null;
    public remainingGem:number=0;
    static instance: GameManager=null;
    private gameOver:boolean=false;
    private spawnRadius:number=0;
    private ballRadius:number=0;
    private timeLeft:number=0;
    private scores:number[]=[0,0];
    private gems: Node[] = [];
    private tmpPos: Vec3 = new Vec3();
    private snapTimer: number = 0;
    private simTime: number = 0;
    private snapBuf: { t: number; balls: { x: number; y: number; z: number }[] }[] = [];
    private renderTime: number = 0;

    protected onLoad(): void {
        GameManager.instance = this;
        net.on('peerJoined', this.onPeerJoined);
        net.on('startConfig', this.onStartConfig);
        net.on('input',this.onInput);
        net.on('snapshot',this.onSnapshot);
        net.on('gameOver',this.onGameOver);
        net.on('rematch',this.onRematch);
        net.on('gemTaken',this.onGemTaken);
    }
    protected onDestroy(): void {
        net.off('peerJoined', this.onPeerJoined);
        net.off('startConfig', this.onStartConfig);
        net.off('input',this.onInput);
        net.off('snapshot',this.onSnapshot);
        net.off('gameOver',this.onGameOver);
        net.off('rematch',this.onRematch);
        net.off('gemTaken',this.onGemTaken);
    }
    private onSnapshot = (msg: any) => {
        if(this.role !== 'guest' || this.balls.length === 0)
            return ;
        if (this.snapBuf.length === 0)
            this.renderTime = msg.t - SNAP_DELAY;
        this.snapBuf.push({ t: msg.t, balls: msg.balls });
        while (this.snapBuf.length > 2 && this.snapBuf[1].t <= this.renderTime)
            this.snapBuf.shift();
        if (this.snapBuf.length > 120)
            this.snapBuf.splice(0, this.snapBuf.length - 120);
        for(let i=0;i<this.gems.length;i++){
            if(!msg.gems[i] && isValid(this.gems[i])){
                const gc = this.gems[i].getComponent(GemController);
                if(gc)
                    gc.vanish();
            }
        }
        this.timeLeft = msg.timeLeft;
        this.timeLabel.string =`Time: ${Math.ceil(this.timeLeft)}`;
        this.scores = msg.scores;
        this.updateScoreLabel();
    }
    private sendSnapshot() {
        const snap = {
            t: this.simTime,
            balls: this.balls.map((b) => {
                const p=b.worldPosition;
                return {x:p.x, y:p.y, z:p.z};
            }),
            gems: this.gems.map((g) => isValid(g)),
            timeLeft: this.timeLeft,
            scores: this.scores,
        };
        net.send('snapshot',snap);
    }
    private onInput = (msg:any) => {
        if(this.balls[1])
            this.balls[1].getComponent(BallController).setKeys(msg);
    };
    private onPeerJoined = () => {
        this.startNewRound();
    }
    private onRematch = () => {
        if (this.role !== 'host' || !this.gameOver)
            return;
        this.startNewRound();
    }
    private startNewRound() {
        this.role = 'host';
        const config = this.generateStartConfig();
        this.applyStartConfig(config);
        net.send('startConfig', { config });
    }
    private onStartConfig = (msg: any) => {
        this.role = 'guest';
        this.applyStartConfig(msg.config);
    }
    private onGameOver = (msg: any) => {
        if (this.gameOver)
            return;
        this.scores = msg.scores;
        this.updateScoreLabel();
        this.showResult(msg.winner);
    }
    private onGemTaken = (msg: any) => {
        if (this.role !== 'guest')
            return;
        if (msg.gemIndex >= 0 && isValid(this.gems[msg.gemIndex])) {
            const gc = this.gems[msg.gemIndex].getComponent(GemController);
            if (gc)
                gc.vanish();
        }
        this.spawnPopup(new Vec3(msg.x, msg.y, msg.z), msg.gemType);
        if (msg.playerId === 2)
            this.cameraFollow.shakeCamera(msg.amount);
    }
    private updateScoreLabel() {
        const my = this.role === 'host' ? 0 : 1;
        const other = 1 - my;
        this.scoreLabel.string = `你 ${this.scores[my]} : ${this.scores[other]} 对手`;
    }
    private winnerByScore(): number {
        if (this.scores[0] > this.scores[1]) return 1;
        if (this.scores[1] > this.scores[0]) return 2;
        return 0;
    }
    private showResult(winner: number) {
        this.gameOver = true;
        this.timeLeft = 0;
        this.timeLabel.string = `Time: ${Math.ceil(this.timeLeft)}`;
        this.cameraFollow.stopFollow();
        for (const b of this.balls)
            b.getComponent(BallController).enabled = false;
        const myId = this.role === 'host' ? 1 : 2;
        this.resultlabel.string = winner === 0 ? '平局' : (winner === myId ? '你赢了' : '你输了');
        this.resultPanel.active = true;
    }
    private finishGame(winner: number) {
        if (this.gameOver)
            return;
        net.send('gameOver', { winner, scores: this.scores });
        this.showResult(winner);
    }
    private generateStartConfig(): StartConfig {
        const radius = Math.random() * 5 + 5;
        const balls = [{ x: -1.5, y: 1, z: 0 }, { x: 1.5, y: 1, z: 0 }];
        const gems: GemSpawn[] = [];
        let lim = 10;
        while (gems.length < this.GemCount) {
            const angle = Math.random() * 2 * Math.PI;
            const r = 0.7 + (radius - 0.7) * Math.sqrt(Math.random());
            const x = r * Math.cos(angle), z = r * Math.sin(angle);
            let flag = 1;
            for (const it of gems) {
                if ((it.x - x) ** 2 + (it.z - z) ** 2 <= 0.25) {
                    flag = 0;
                    break;
                }
            }
            if (flag) {
                for (const b of balls) {
                    if ((b.x - x) ** 2 + (b.z - z) ** 2 < 1) {
                        flag = 0;
                        break;
                    }
                }
            }
            if (!flag) {
                lim--;
                if (lim != 0)
                    continue;
            }
            lim = 10;
            gems.push({ x, z, type: this.rollGemType() });
        }
        return { radius, balls, gems };
    }
    private applyStartConfig(config: StartConfig) {
        if (isValid(this.Plane))
            this.Plane.destroy();
        for (const b of this.balls)
            if (isValid(b))
                b.destroy();
        for (const g of this.gems)
            if (isValid(g))
                g.destroy();
        this.balls = [];
        this.gems = [];
        this.gameOver = false;
        this.remainingGem = 0;
        this.snapTimer = 0;
        this.simTime = 0;
        this.snapBuf = [];
        this.renderTime = 0;
        this.resultPanel.active = false;
        this.cameraFollow.resumeFollow();
        this.spawnRadius = config.radius;
        this.ballRadius = 0.7;

        this.Plane = instantiate(this.CyclePlane);
        this.Plane.setParent(this.node);
        this.Plane.setPosition(0, -0.2, 0);
        this.Plane.setScale(config.radius * 2, 0.2, config.radius * 2);

        config.balls.forEach((p, i) => {
            const ball = instantiate(this.startBall);
            ball.setParent(this.node);
            ball.setPosition(p.x, p.y, p.z);
            ball.setScale(0.7, 0.7, 0.7);
            const mat = ball.getComponent(MeshRenderer).getMaterialInstance(0);
            mat?.setProperty('mainColor', BALL_COLORS[i]);
            const bc =ball.getComponent(BallController);
            bc.playerId = i + 1;
            if(this.role === 'host')
                bc.keysFromNet = (i===1);
            else{
                bc.canPush = false;
                bc.enabled = (i===1);
                bc.reportInput = (i===1);
                ball.getComponent(RigidBody).enabled = false;
            }
            this.balls.push(ball);
        });
        this.cameraFollow.target = this.balls[this.role === 'host' ? 0 : 1];

        for (const g of config.gems) {
            const gem = instantiate(this.gemPrefab);
            const gc = gem.getComponent(GemController);
            gc.gemType = g.type;
            gc.localLogic = (this.role === 'host');
            gem.setParent(this.node);
            gem.setPosition(new Vec3(g.x, 0.15, g.z));
            this.gems.push(gem);
            this.remainingGem++;
        }

        this.timeLeft = this.timeLimit;
        this.scores = [0, 0];
        this.updateScoreLabel();
        this.timeLabel.string = `Time: ${Math.ceil(this.timeLeft)}`;
    }
    private rollGemType():GemType {
        const r = Math.random();
        if(r<0.5)
            return GemType.Yellow;
        if(r<0.8)
            return GemType.Red;
        return GemType.Blue;
    }
    spawnPopup(pos:Vec3,type:GemType) {
        const popup=instantiate(this.popupPrefab);
        popup.setParent(this.canvas);
        popup.getComponent(Label).string=`+${this.scoreOf(type)}`;
        popup.getComponent(Label).color=GEM_COLORS[type];
        const above=new Vec3();
        Vec3.add(above,pos,new Vec3(0,1,0));
        const uiPos=new Vec3();
        this.mainCamera.convertToUINode(above,this.canvas,uiPos);
        popup.setPosition(uiPos);
        const end=new Vec3(uiPos.x,uiPos.y+5,uiPos.z);
        tween(popup)
        .to(0.8,{position:end},{easing:'quadOut'})
        .call(()=>{popup.destroy();})
        .start();
        tween(popup.getComponent(UIOpacity))
        .to(0.8,{opacity:0})
        .start();
    }

    private scoreOf(type:GemType):number {
        switch (type) {
            case GemType.Red: return 20;
            case GemType.Blue: return 30;
            default: return 10;
        }
    }
    private removeGem() {
        this.remainingGem-=1;
        if(this.remainingGem==0)
            this.finishGame(this.winnerByScore());
    }
    onGemExpired() {
        if(this.gameOver)
            return ;
        this.removeGem();
    }
    onGameDestroyed(pos:Vec3,type:GemType,playerId:number,gemNode:Node) {
        if(this.gameOver)
            return ;
        const speed=this.balls[playerId-1].getComponent(BallController).lastVel.length();
        console.log(speed);
        let amount=speed*0.06;
        amount=Math.max(0.05,Math.min(amount,0.4));
        if (playerId === 1)
            this.cameraFollow.shakeCamera(amount);
        net.send('gemTaken', { x: pos.x, y: pos.y, z: pos.z, gemType: type, playerId, gemIndex: this.gems.indexOf(gemNode), amount });
        this.spawnPopup(pos,type);
        this.scores[playerId-1]+=this.scoreOf(type);
        this.updateScoreLabel();
        this.onGemExpired();
    }

    restart(){
        if (this.role === 'host')
            this.startNewRound();
        else if (this.role === 'guest')
            net.send('rematch');
    }

    update(deltaTime: number) {
        if(this.gameOver || this.balls.length === 0)
            return ;
        if(this.role === 'host') {
            this.timeLeft-=deltaTime;
            this.simTime += deltaTime;
            this.timeLabel.string=`Time: ${Math.ceil(this.timeLeft)}`;
            if(this.balls[0].worldPosition.y<-5) { this.finishGame(2); return; }
            if(this.balls[1].worldPosition.y<-5) { this.finishGame(1); return; }
            if(this.timeLeft<=0) { this.finishGame(this.winnerByScore()); return; }
            this.snapTimer += deltaTime;
            if(this.snapTimer>=SNAP_INTERVAL) {
                this.snapTimer -= SNAP_INTERVAL;
                if(this.snapTimer>SNAP_INTERVAL)
                    this.snapTimer = 0;
                this.sendSnapshot();
            }
        }
        else {
            this.renderTime += deltaTime;
            const buf = this.snapBuf;
            if (buf.length >= 2) {
                while (buf.length > 2 && buf[1].t <= this.renderTime)
                    buf.shift();
                const a = buf[0], b = buf[1];
                const span = b.t - a.t;
                const alpha = span > 0 ? Math.min(Math.max((this.renderTime - a.t) / span, 0), 1) : 1;
                for (let i = 0; i < this.balls.length; i++) {
                    const pa = a.balls[i], pb = b.balls[i];
                    this.tmpPos.set(pa.x + (pb.x - pa.x) * alpha, pa.y + (pb.y - pa.y) * alpha, pa.z + (pb.z - pa.z) * alpha);
                    this.balls[i].setWorldPosition(this.tmpPos);
                }
            }
        }
    }
}