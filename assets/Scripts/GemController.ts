import { _decorator, BoxCollider, Collider, Component, ICollisionEvent, MeshCollider, MeshRenderer, Node, primitives, RigidBody, utils } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('GemController')
export class GemController extends Component {

    @property
    public rotateSpeed:number=90;
    
    private angle:number=0;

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
            GameManager.instance.onGameDestroyed();
            this.node.destroy();
        }
    }
    update(deltaTime: number) {
        this.angle=(deltaTime*this.rotateSpeed+this.angle)%360;
        this.node.setRotationFromEuler(0,this.angle,0);
    }
}


