import { _decorator, BoxCollider, Collider, Component, ICollisionEvent, Node, RigidBody } from 'cc';
import { GameManager } from './GameManager';
const { ccclass, property } = _decorator;

@ccclass('GemController')
export class GemController extends Component {


    start() {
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
        
    }
}


