import { _decorator, Component, EventKeyboard, Input, input, KeyCode, RigidBody, Vec3 } from 'cc';
import { net } from './NetClient';
const { ccclass, property } = _decorator;

@ccclass('BallController')
export class BallController extends Component {

    @property
    public maxForce:number=7;
    @property
    public minForce:number=2;
    @property
    public chargeTime:number=1;

    public playerId: number = 0; // 1=红球(房主) 2=蓝球(客机)
    public keysFromNet: boolean = false;
    public reportInput: boolean = false;
    public canPush: boolean = true;
    public currentForce:number=0;
    private chargeTimer:number=0;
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
        if(this.keysFromNet)
            return ;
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
        if(this.reportInput)
            net.send('input',{w:this.wDown , s:this.sDown, a:this.aDown, d:this.dDown});
    }
    public setKeys(keys: {w:boolean, s:boolean, a:boolean, d:boolean}) {
        this.wDown=keys.w;
        this.sDown=keys.s;
        this.aDown=keys.a;
        this.dDown=keys.d;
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
        if(this.canPush)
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
            this.chargeTimer+=deltaTime;
            const t=Math.min(this.chargeTimer/this.chargeTime,1);
            const force=this.minForce+(this.maxForce-this.minForce)*Math.sqrt(t);
            this.currentForce=force;
            // console.log(this.chargeTimer.toFixed(2),t.toFixed(2));
            // console.log(force);
            dir.normalize();
            dir.multiplyScalar(force);
            // this.rb.applyForce(dir);
            if(this.canPush)
                this.rb.applyForce(dir);
        }
        else{
            this.chargeTimer=0;
            this.currentForce=0;
        }
    }
}
