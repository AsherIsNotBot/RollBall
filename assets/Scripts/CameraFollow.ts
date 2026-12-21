import { _decorator, Camera, Component, math, Node, Vec3 } from 'cc';
import { BallController } from './BallController';
const { ccclass, property } = _decorator;

@ccclass('CameraFollow')
export class CameraFollow extends Component {
    
    public target:Node=null;
    @property(Vec3)
    public offset:Vec3=new Vec3(0,6,4);
    @property
    public followspeed:number=3;
    @property
    zoomSpeed:number=7;
    @property
    public maxFov:number=70;

    private cam:Camera=null;
    private baseFov:number=0;
    private curFov:number=0;
    private basePos:Vec3=new Vec3();
    private shake:number=0;
    private tmp:Vec3 = new Vec3();
    private frozen:boolean=false;
    
    protected lateUpdate(dt: number): void {
        if(this.target!==null && !this.frozen){
            Vec3.add(this.tmp,this.target.worldPosition,this.offset);
            Vec3.lerp(this.basePos,this.basePos,this.tmp,Math.min(this.followspeed*dt,1));
            const bc = this.target.getComponent(BallController);
            const raw=(bc.currentForce-bc.minForce)/(bc.maxForce-bc.minForce);
            const progress=Math.min(Math.max(raw,0),1);
            const targetFov=this.baseFov+(this.maxFov-this.baseFov)*progress;
            this.curFov=this.curFov+(targetFov-this.curFov)*Math.min(this.zoomSpeed*dt,1);
            this.cam.fov=this.curFov;
        }
        Vec3.copy(this.tmp,this.basePos);
        this.tmp.x+=(Math.random()*2-1)*this.shake;
        this.tmp.y+=(Math.random()*2-1)*this.shake;
        this.node.setWorldPosition(this.tmp);
        this.shake-=1*dt;
        if(this.shake<=0)
            this.shake=0;

    }

    stopFollow(){
        this.frozen=true;
    }

    resumeFollow(){
        this.frozen=false;
    }

    shakeCamera(amount:number){
        this.shake=amount;
    }

    start() {
        Vec3.copy(this.basePos,this.node.worldPosition);
        this.cam=this.node.getComponent(Camera);
        this.baseFov=this.cam.fov;
        this.curFov=this.baseFov;
    }

    update(deltaTime: number) {
        
    }

}