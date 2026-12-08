// Capability-based device profile. Collects no identifiers and sends/stores nothing.
(function(root){
  "use strict";
  function getDeviceProfile(input){
    const v=input||{};
    const width=Math.max(0,Number(v.width)||0),height=Math.max(0,Number(v.height)||0);
    const dpr=Math.max(1,Math.min(4,Number(v.devicePixelRatio)||1));
    const touch=Number(v.maxTouchPoints)||0;
    const pixels=width*height*dpr*dpr;
    const webgl=!!v.webgl;
    const tier=!webgl?"unsupported":pixels>8000000?"high":pixels>3000000?"medium":"conservative";
    return Object.freeze({
      supported:webgl,reason:webgl?null:"WebGL is unavailable on this browser/device",
      input:{touch:touch>0,pointer:true,keyboard:true},
      viewport:{width,height,devicePixelRatio:dpr},
      qualityTier:tier,
      renderer:{pixelRatio:tier==="high"?Math.min(dpr,1.5):1,antialias:false,powerPreference:"high-performance"}
    });
  }
  function detect(){
    const canvas=typeof document!=="undefined"?document.createElement("canvas"):null;
    let webgl=false;
    try{webgl=!!(canvas&&(canvas.getContext("webgl")||canvas.getContext("experimental-webgl")));}catch(e){}
    return getDeviceProfile({
      width:typeof innerWidth==="number"?innerWidth:0,
      height:typeof innerHeight==="number"?innerHeight:0,
      devicePixelRatio:typeof devicePixelRatio==="number"?devicePixelRatio:1,
      maxTouchPoints:typeof navigator!=="undefined"?navigator.maxTouchPoints:0,
      webgl
    });
  }
  const api=Object.freeze({getDeviceProfile,detect});
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  root.PEN_DEVICE_COMPAT=api;
})(typeof window!=="undefined"?window:globalThis);
