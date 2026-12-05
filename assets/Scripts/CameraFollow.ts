import { _decorator, Component, Node, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('CameraFollow')
export class CameraFollow extends Component {
    
    public target:Node=null;
    @property(Vec3)
    public offset:Vec3=new Vec3(0,6,4);
    @property
    public followspeed:number=3;
    private tmp:Vec3 = new Vec3();
    
    protected lateUpdate(dt: number): void {
        if(this.target!==null){
            Vec3.add(this.tmp,this.target.worldPosition,this.offset);
            Vec3.lerp(this.tmp,this.node.worldPosition,this.tmp,this.followspeed*dt);
            this.node.setWorldPosition(this.tmp);
        }

    }

    start() {

    }

    update(deltaTime: number) {
        
    }
}


