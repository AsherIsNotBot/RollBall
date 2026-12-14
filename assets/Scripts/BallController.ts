import { _decorator, Component, EventKeyboard, Input, input, KeyCode, RigidBody, Vec3 } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('BallController')
export class BallController extends Component {

    @property
    public moveForce:number=3;

    public lastVel:Vec3=new Vec3();
    private rb:RigidBody=null;
    private wDown:boolean=false;
    private sDown:boolean=false;
    private aDown:boolean=false;
    private dDown:boolean=false;
    start() {
        this.rb=this.getComponent(RigidBody)
        input.on(Input.EventType.KEY_DOWN,this.onKeyDown,this)
        input.on(Input.EventType.KEY_UP,this.onKeyUp,this)
    }
    keyTouch(event:EventKeyboard,flag:boolean){
        if(event.keyCode === KeyCode.KEY_W){
            this.wDown=flag;
        }
        if(event.keyCode === KeyCode.KEY_S){
            this.sDown=flag;
        }
        if(event.keyCode === KeyCode.KEY_A){
            this.aDown=flag;
        }
        if(event.keyCode === KeyCode.KEY_D){
            this.dDown=flag;
        }
    }
    onKeyUp(event:EventKeyboard) {
        // console.log(event.keyCode+'up');
        this.keyTouch(event,false);
    }
    onKeyDown(event:EventKeyboard) {
        // console.log(event.keyCode+'down');
        this.keyTouch(event,true);
    }
    protected onDestroy(): void {
        input.off(Input.EventType.KEY_DOWN,this.onKeyDown,this)
        input.off(Input.EventType.KEY_UP,this.onKeyUp,this)
    }
    update(deltaTime: number) {
        this.rb.getLinearVelocity(this.lastVel);
        const dir=new Vec3(0,0,0);
        if(this.wDown)
            dir.z-=1;
        if(this.sDown)
            dir.z+=1;
        if(this.aDown)
            dir.x-=1;
        if(this.dDown)
            dir.x+=1;
        if(dir.lengthSqr()>0){
            dir.normalize();
            dir.multiplyScalar(this.moveForce);
            this.rb.applyForce(dir);
        }
    }
}


