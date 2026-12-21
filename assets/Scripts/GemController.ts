import { _decorator, BoxCollider, Collider, Color, Component, ICollisionEvent, MeshCollider, MeshRenderer, Node, primitives, RigidBody, tween, utils, Vec3 } from 'cc';
import { GameManager } from './GameManager';
import { BallController } from './BallController';
const { ccclass, property } = _decorator;
export enum GemType {
    Yellow,
    Red,
    Blue,
}
export const GEM_COLORS:Color[] = [
            new Color(255,220,0,255), // Yellow
            new Color(255,40,40,255), // Red
            new Color(40,110,255,255), // Blue
];
@ccclass('GemController')
export class GemController extends Component {

    @property
    public rotateSpeed:number=90;
    
    public localLogic: boolean = true;
    public gemType:GemType=GemType.Yellow;
    private blueLife:number=10;
    private timeLeft:number=0;
    private angle:number=0;
    private dead:boolean=false;

    start() {
        const geo=primitives.cone(0.5,1,{radialSegments:4});
        const gemMesh=utils.MeshUtils.createMesh(geo);
        const render=this.getComponentsInChildren(MeshRenderer);
        const color=GEM_COLORS[this.gemType];
        for(const r of render){
            const mat=r.getMaterialInstance(0);
            mat?.setProperty('mainColor',color);
            mat?.setProperty('emissive',color);
            r.mesh=gemMesh;
        }
        const list=this.getComponentsInChildren(Collider);
        for(const c of list){
            c.on('onCollisionEnter',this.onHit,this)
        }
        this.timeLeft=this.blueLife;
    }
    private expire() {
        if(this.dead)
            return ;
        this.dead=true;
        this.getComponent(Collider).enabled=false;
        GameManager.instance.onGemExpired();
        tween(this.node)
        .to(0.1,{scale:new Vec3(0,0,0)})
        .call(()=> {this.node.destroy()})
        .start();
    }
    public vanish() {
        if(this.dead)
            return ;
        this.dead=true;
        const c = this.getComponent(Collider);
        if(c)
            c.enabled=false;
        tween(this.node)
        .to(0.06,{scale: new Vec3(0.5,0.5,0.5)})
        .to(0.1,{scale: new Vec3(0,0,0)})
        .call(() => {this.node.destroy();})
        .start();

    }
    onHit(event:ICollisionEvent) {
        if(!this.localLogic)
            return ;
        if(event.otherCollider.node.name === 'Ball'){
            if(this.dead)
                return ;
            this.dead=true;
            this.getComponent(Collider).enabled=false;
            const p=new Vec3();
            event.contacts[0].getWorldPointOnA(p);
            const pid=event.otherCollider.node.getComponent(BallController).playerId;
            GameManager.instance.onGameDestroyed(p,this.gemType,pid,this.node);
            tween(this.node)
            .to(0.06,{scale:new Vec3(0.5,0.5,0.5)})
            .to(0.10,{scale:new Vec3(0,0,0)})
            .call(()=>{
                this.node.destroy();
            })
            .start();
            
        }
    }
    update(deltaTime: number) {
        this.angle=(deltaTime*this.rotateSpeed+this.angle)%360;
        this.node.setRotationFromEuler(0,this.angle,0);
        if(!this.localLogic)
            return ;
        if(this.gemType==GemType.Blue && !this.dead){
            this.timeLeft-=deltaTime;
            if(this.timeLeft<=0){
                this.expire();
                return ;
            }
            if(this.timeLeft<=3){
                const ratio=this.timeLeft/3;
                const s=0.3*(0.4+0.6*ratio)*(0.8+0.2*Math.sin(this.timeLeft*20));
                this.node.setScale(s,s,s);
            }
        }
    }
}