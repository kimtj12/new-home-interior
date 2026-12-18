declare module 'n8ao' {
  import type {Scene, Camera, Color, WebGLRenderer, WebGLRenderTarget} from 'three'
  export class N8AOPass {
    constructor(scene:Scene,camera:Camera,width:number,height:number)
    setSize(width:number,height:number):void
    renderToScreen:boolean
    beautyRenderTarget: WebGLRenderTarget
    configuration:{
      gammaCorrection:boolean,aoRadius:number, distanceFalloff:number, intensity:number, color:Color, aoSamples:number,denoiseSamples:number,
      denoiseRadius:number,halfRes:boolean,transparencyAware:boolean,depthMips:boolean
    }
    render(renderer:WebGLRenderer,target?:WebGLRenderTarget):void
  }
}
