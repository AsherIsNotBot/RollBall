import { _decorator, Component, instantiate, Label, Node, Prefab, Vec3, director, Scene  } from 'cc';
import { BallController } from './BallController';
import { CameraFollow } from './CameraFollow';
const { ccclass, property } = _decorator;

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
    timeLimit:number=120;

    private Ball:Node=null;
    private Plane:Node=null;
    public remainingGem:number=0;
    static instance: GameManager=null;
    private gameOver:boolean=false;
    private didWin:boolean=true;
    private spawnRadius:number=0;
    private ballRadius:number=0;
    private timeLeft:number=0;
    private score:number=0;

    protected onLoad(): void {
        this.Ball=instantiate(this.startBall);
        this.Ball.setParent(this.node);
        this.Ball.setPosition(0,1,0);
        this.Ball.setScale(0.7,0.7,0.7);
        this.ballRadius=this.Ball.scale.x;

        this.Plane=instantiate(this.CyclePlane);
        this.Plane.setParent(this.node);
        this.Plane.setPosition(0,-0.2,0);
        this.spawnRadius=(Math.random()*5)+5;
        this.Plane.setScale(this.spawnRadius*2,0.2,this.spawnRadius*2);

        this.cameraFollow.target=this.Ball;
        
        GameManager.instance=this;
    }
    onGameDestroyed() {
        this.remainingGem-=1;
        this.score+=10;
        this.scoreLabel.string=`Score: ${this.score}`;
        if(this.remainingGem===0){
            this.endGame();
        }
    }
    restart(){
        director.loadScene('scene');
    }
    start() {
        const arr:{x:number,z:number}[]=[];
        let lim:number=10;
        while(this.remainingGem<this.GemCount){
            let angle=Math.random()*2*Math.PI;
            let r=this.ballRadius+(this.spawnRadius-this.ballRadius)*Math.sqrt(Math.random());
            let x=r*Math.cos(angle),z=r*Math.sin(angle);
            let flag=1;
            for(const it of arr){
                if((it.x-x) ** 2 + (it.z-z) ** 2<=0.25){
                    flag=0;
                    break;
                }
            }
            if(!flag){
                lim--;
                if(lim!=0)
                continue;
            }
            lim=10;
            arr.push({x,z});
            const gem=instantiate(this.gemPrefab);
            gem.setParent(this.node);
            gem.setPosition(new Vec3(x,0.15,z));
            this.remainingGem++;
        }
        this.timeLeft=this.timeLimit;
        this.score=0;
        this.scoreLabel.string=`Score: ${this.score}`;
        this.timeLabel.string=`Time: ${Math.ceil(this.timeLeft)}`;
    }
    endGame() {
        this.gameOver=true;
        this.timeLeft=0;
        this.timeLabel.string=`Time: ${Math.ceil(this.timeLeft)}`;
        console.log((this.didWin===true ? '游戏胜利' : '游戏失败'));
        this.resultlabel.string=(this.didWin===true ? '游戏胜利' : '游戏失败');
        this.resultPanel.active=true;
        this.cameraFollow.enabled=false;
        this.Ball.getComponent(BallController).enabled=false;
    }
    update(deltaTime: number) {
        if(this.gameOver)
            return ;
        this.timeLeft-=deltaTime;
        this.timeLabel.string=`Time: ${Math.ceil(this.timeLeft)}`;
        if(this.Ball.worldPosition.y<-5 || this.timeLeft<=0){
            this.didWin=false;
            this.endGame();
        }
    }
}


