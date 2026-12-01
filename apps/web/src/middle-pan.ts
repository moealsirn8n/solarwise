import type {Camera} from './designer-camera';
import {panCamera} from './designer-camera.ts';
export const MIDDLE_BUTTON_MASK=4;
export type MiddlePan={pointerId:number;startX:number;startY:number;unitsPerPixel:number;camera:Camera};
export function middlePanCamera(d:MiddlePan,x:number,y:number):Camera{return panCamera(d.camera,x-d.startX,y-d.startY,d.unitsPerPixel);}
export function isMiddleHeld(buttons:number){return (buttons&MIDDLE_BUTTON_MASK)!==0;}
