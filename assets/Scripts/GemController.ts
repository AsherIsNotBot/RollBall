import { _decorator, BoxCollider, Collider, Component, ICollisionEvent, MeshCollider, MeshRenderer, Node, primitives, RigidBody, tween, utils, Vec3 } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('GemController')
export class GemController extends Component {

    @property
    public rotateSpeed:number=90;
    
    private angle:number=0;
    private dead:boolean=false;

    start() {
        const geo=primitives.cone(0.5,1,{radialSegments:4});
        const gemMesh=utils.MeshUtils.createMesh(geo);
        const render=this.getComponentsInChildren(MeshRenderer);
        for(const r of render){
            r.mesh=gemMesh;
        }
        const list=this.getComponentsInChildren(Collider);
        for(const c of list){
            c.on('onCollisionEnter',this.onHit,this)
        }
    }
    onHit(event:ICollisionEvent) {
        if(event.otherCollider.node.name === 'Ball'){
            if(this.dead)
                return ;
            this.dead=true;
            this.getComponent(Collider).enabled=false;
            const p=new Vec3();
            event.contacts[0].getWorldPointOnA(p);
            GameManager.instance.onGameDestroyed(p);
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
    }
}


