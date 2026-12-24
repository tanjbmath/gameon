// Preview style. Retain original PBR maps, shadows, seasonal masks and animations.
// No extra geometry or full-screen render passes.
export function createCozyToon(){
  const seen=new WeakSet();
  function material(mat){
    if(!mat?.isMeshStandardMaterial||seen.has(mat)||mat.transparent)return;
    seen.add(mat);
    const compile=mat.onBeforeCompile;
    const key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>key+'|cozy-toon-v1';
    mat.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      // Quantize the lighting ratio, not the base texture. This retains
      // face, clothing, window and timber details from original assets.
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 cozyBase=max(diffuseColor.rgb,vec3(.035));
        float cozyIllum=dot(outgoingLight,vec3(.2126,.7152,.0722))/
          max(dot(cozyBase,vec3(.2126,.7152,.0722)),.035);
        float cozyBand=.50+.25*smoothstep(.48,.54,cozyIllum)+.24*smoothstep(.84,.91,cozyIllum)
          +.22*smoothstep(1.25,1.34,cozyIllum);
        float cozyScale=clamp(cozyBand/max(cozyIllum,.20),.68,1.2);
        float cozyEdge=pow(1.0-clamp(abs(dot(normal,(isOrthographic?vec3(0.0,0.0,1.0):normalize(vViewPosition)))),0.0,1.0),5.0);
        outgoingLight*=mix(1.0,cozyScale,.90);
        outgoingLight*=1.0-.38*cozyEdge;
        #include <opaque_fragment>
      `);
    };
    mat.needsUpdate=true;
  }
  function apply(scene){
    scene.traverseVisible(obj=>{
      if(obj.isMesh)for(const mat of [obj.material].flat())material(mat);
    });
  }
  return {apply};
}

// Large softly edged, irregular painted grass patches; world-space pattern
// stays in place when walking or orbiting. No terrain geometry edits.
export function paintedGround(mesh){
  const mat=mesh.material;
  const compile=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'cozy-painted-ground-v1';
  mat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 paintPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\npaintPosition=(modelMatrix*vec4(position,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 paintPosition;')
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=paintPosition;
      float field=.48*sin(p.x*.51+sin(p.y*.37)*1.9)+.34*cos(p.y*.70+sin(p.x*.42)*1.7)+.18*sin((p.x-p.y)*1.31);
      float patchA=smoothstep(-.27,-.20,field);
      float patchB=smoothstep(.28,.35,field);
      float grassMask=smoothstep(-.025,.025,diffuseColor.g-diffuseColor.r);
      vec3 patchTint=mix(vec3(.71,.86,.73),vec3(.99,1.03,.90),patchA);
      patchTint=mix(patchTint,vec3(1.13,1.12,.81),patchB);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*patchTint,grassMask);
      `);
  };
  mat.needsUpdate=true;
}

// Speckled earth, subtle broad brushwork and small stone marks; no new mesh.
export function paintedTrail(mesh){
  const mat=mesh.material;
  mat.customProgramCacheKey=()=> 'cozy-painted-trail-v1';
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 trailPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntrailPosition=(modelMatrix*vec4(position,1.0)).xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 trailPosition;')
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=trailPosition;
      float brush=sin(p.x*2.7+sin(p.y*1.6)*1.4)*cos(p.y*2.2-sin(p.x*1.8));
      float stone=smoothstep(.82,.88,brush);
      float wash=smoothstep(-.65,-.56,sin(p.x*.76+sin(p.y*.8)*2.)*cos(p.y*.86));
      diffuseColor.rgb*=mix(vec3(.77,.70,.68),vec3(1.06,1.015,.99),wash);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.79,.65,.59),stone*.43);
      `);
  };
  mat.needsUpdate=true;
}
