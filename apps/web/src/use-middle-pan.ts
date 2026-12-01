import {useRef} from 'react';
import type React from 'react';
import type {Camera} from './designer-camera';
import {middlePanCamera,isMiddleHeld,type MiddlePan} from './middle-pan';
/** Capture before component handlers: middle drag never changes selection, wiring, or geometry. */
export function useMiddlePan(camera:Camera,onCamera:(c:Camera)=>void,canStart:()=>boolean=()=>true){
 const gesture=useRef<(MiddlePan&{cursor:string})|null>(null);
 const end=(el:SVGSVGElement,pointerId:number)=>{const d=gesture.current;if(!d||d.pointerId!==pointerId)return;gesture.current=null;el.style.cursor=d.cursor;if(el.hasPointerCapture(pointerId))el.releasePointerCapture(pointerId);};
 const props:React.SVGProps<SVGSVGElement>={
  onPointerDownCapture:e=>{if(e.button!==1)return;e.preventDefault();e.stopPropagation();if(gesture.current||!canStart()||e.buttons!==4)return;const el=e.currentTarget,m=el.getScreenCTM();if(!m)return;const scale=Math.hypot(m.a,m.b);if(!(scale>0&&Number.isFinite(scale)))return;el.setPointerCapture(e.pointerId);gesture.current={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,unitsPerPixel:1/scale,camera,cursor:el.style.cursor};el.style.cursor='grabbing';},
  onPointerMoveCapture:e=>{const d=gesture.current;if(!d||d.pointerId!==e.pointerId)return;e.preventDefault();e.stopPropagation();if(!isMiddleHeld(e.buttons)){end(e.currentTarget,e.pointerId);return;}onCamera(middlePanCamera(d,e.clientX,e.clientY));},
  onPointerUpCapture:e=>{const d=gesture.current;if(!d||d.pointerId!==e.pointerId)return;e.preventDefault();e.stopPropagation();if(!isMiddleHeld(e.buttons)){onCamera(middlePanCamera(d,e.clientX,e.clientY));end(e.currentTarget,e.pointerId);}},
  onPointerCancelCapture:e=>{if(gesture.current?.pointerId!==e.pointerId)return;e.stopPropagation();end(e.currentTarget,e.pointerId);},
  onLostPointerCaptureCapture:e=>{if(gesture.current?.pointerId!==e.pointerId)return;e.stopPropagation();end(e.currentTarget,e.pointerId);},
  onMouseDownCapture:e=>{if(e.button===1){e.preventDefault();e.stopPropagation();}},
  onAuxClickCapture:e=>{if(e.button===1){e.preventDefault();e.stopPropagation();}}
 };
 return {props,active:gesture};
}
