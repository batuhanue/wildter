export interface Setup {
 spring:number;comp:number;reb:number;sway:number;labSpring?:boolean;scenario:string;gas:number;brake:number;steer:number;psi:number;bias:number;gear:number;drive:string;front:string;rear:string;clutch:string;engage:number;range:string;tcs:boolean;abs:boolean;park?:boolean;off?:boolean;autoBox?:boolean
}
export interface Contact {
 kind:string;psi?:number;roll?:number;rut:number;scale:number;du:number;dv:number;normal:number;power:number;steer:number;ct:{w:number[];p:number[];n:number[]}
 ix:number;iy:number;limit:number;drive:number;brake:number;slip:number;Fx:number;Fy:number;RR:number
}
export interface State {
 w:number[];angle:number[];sink:number[];e:number;et:number;ct:number;cs:number;frontT:number;rearT:number;power:Record<string,number>;engagement:number;cut:number;ratio:number;tele:{kind:string}[]
}
export function defaults():Setup
export function fresh(c:Setup):State
export function advance(s:State,c:Setup,inputs:Contact[]):void
export const surfaces:Record<string,{mu?:number;side?:number}>
export function steerAim(input:number,speed:number,nose:number,tail:number,mu:number,side:number):number
export const HULL:{long:number,wide:number,high:number,keel:number,seal:number,rho:number}
export function wade(under:number,u:number[],flood:number,mass:number,dt:number):number[]
