import { _decorator, Component, math, Node, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('CameraFollow')
export class CameraFollow extends Component {
    
    public target:Node=null;
    @property(Vec3)
    public offset:Vec3=new Vec3(0,6,4);
    @property
    public followspeed:number=3;

    private basePos:Vec3=new Vec3();
    private shake:number=0;
    private tmp:Vec3 = new Vec3();
    private frozen:boolean=false;
    
    protected lateUpdate(dt: number): void {
        if(this.target!==null && !this.frozen){
            Vec3.add(this.tmp,this.target.worldPosition,this.offset);
            Vec3.lerp(this.basePos,this.basePos,this.tmp,this.followspeed*dt);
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

    shakeCamera(amount:number){
        this.shake=amount;
    }

    start() {
        Vec3.copy(this.basePos,this.node.worldPosition);
    }

    update(deltaTime: number) {
        
    }

}


