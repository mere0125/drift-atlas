import * as THREE from "./vendor/three.min.js";
import { SEA_GLSL } from "./sea-motion.js?v=20261203";

// A viewer-local visual atmosphere, independent of the NOAA record.
export function createRain({ scene, camera, water, mobile }) {
  const uniforms = {
    weatherTime: { value: 0 },
    seaTime: { value: 2.4 },
    rainLevel: { value: 0 },
    rainSpeed: { value: 20 },
    rainColor: { value: new THREE.Color(0xb7d8de) },
    weatherAnchor: { value: new THREE.Vector2() },
    oceanOrigin: water.material.uniforms.oceanOrigin,
    waveStrength: water.material.uniforms.waveStrength,
  };
  const count = mobile ? 850 : 1800;
  const seeds = new Float32Array(count * 2 * 4);
  const tails = new Float32Array(count * 2);
  for (let i=0;i<count;i++) {
    const seed = [Math.random(),Math.random(),Math.random(),Math.random()];
    seeds.set(seed,i*8); seeds.set(seed,i*8+4); tails[i*2+1]=1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.BufferAttribute(new Float32Array(count*6),3));
  geometry.setAttribute("rainSeed",new THREE.BufferAttribute(seeds,4));
  geometry.setAttribute("tail",new THREE.BufferAttribute(tails,1));
  const streakMaterial = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false,
    vertexShader: `
      attribute vec4 rainSeed;
      attribute float tail;
      uniform float weatherTime,seaTime,rainLevel,rainSpeed;
      uniform vec2 weatherAnchor,oceanOrigin;
      varying float rainAlpha,surfaceDistance,eyeDistance;
      ${SEA_GLSL}
      void main() {
        vec2 point=weatherAnchor+(rainSeed.xz-.5)*58.;
        float cycle=fract(rainSeed.y-weatherTime*rainSpeed/34.);
        point.x-=cycle*.65;
        float surface=sampleSea(point-oceanOrigin,seaTime).x;
        vec3 world=vec3(point.x,surface+cycle*34.,point.y);
        world+=tail*vec3(.08,-mix(.22,.9,rainLevel),.02);
        surfaceDistance=world.y-surface;
        vec4 eye=viewMatrix*vec4(world,1.);
        eyeDistance=length(eye.xyz);
        rainAlpha=step(rainSeed.w,rainLevel)*(.30+rainSeed.y*.4)*rainLevel;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      uniform vec3 rainColor;
      varying float rainAlpha,surfaceDistance,eyeDistance;
      void main() {
        if(surfaceDistance<0.)discard;
        float alpha=rainAlpha*exp(-eyeDistance*.018);
        gl_FragColor=vec4(rainColor,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const streaks = new THREE.LineSegments(geometry,streakMaterial);
  streaks.frustumCulled=false; streaks.renderOrder=4;
  scene.add(streaks);

  const splashCount=mobile?75:170;
  const splashGeometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
  const splashSeeds=new Float32Array(splashCount*4);
  for(let i=0;i<splashSeeds.length;i++)splashSeeds[i]=Math.random();
  splashGeometry.setAttribute("splashSeed",new THREE.InstancedBufferAttribute(splashSeeds,4));
  splashGeometry.instanceCount=splashCount;
  const splashMaterial=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader: `
      attribute vec4 splashSeed;
      uniform float weatherTime,seaTime,rainLevel;
      uniform vec2 weatherAnchor,oceanOrigin;
      varying vec2 splashUV;
      varying float splashAlpha;
      ${SEA_GLSL}
      void main() {
        float age=fract(weatherTime*1.3+splashSeed.z);
        vec2 point=weatherAnchor+(splashSeed.xy-.5)*45.+position.xy*(.04+age*.75);
        float surface=sampleSea(point-oceanOrigin,seaTime).x;
        vec3 world=vec3(point.x,surface+.045,point.y);
        splashUV=uv;
        splashAlpha=(1.-age)*rainLevel*.26*step(splashSeed.w,rainLevel);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform vec3 rainColor;
      varying vec2 splashUV;
      varying float splashAlpha;
      void main() {
        float ring=1.-smoothstep(.025,.13,abs(length(splashUV*2.-1.)-.74));
        gl_FragColor=vec4(rainColor,ring*splashAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const splashes=new THREE.Mesh(splashGeometry,splashMaterial);
  splashes.frustumCulled=false;splashes.renderOrder=5;scene.add(splashes);
  const daylight=new THREE.Color(0xb7d8de),night=new THREE.Color(0x6f9cab);
  return {
    update(dt,time,level,day) {
      const ease=1-Math.exp(-dt*2.4);
      uniforms.rainLevel.value=THREE.MathUtils.lerp(uniforms.rainLevel.value,level,ease);
      uniforms.rainSpeed.value=THREE.MathUtils.lerp(uniforms.rainSpeed.value,level>.7?29:19,ease);
      uniforms.weatherTime.value=time;uniforms.seaTime.value=time+2.4;
      uniforms.weatherAnchor.value.set(camera.position.x,camera.position.z);
      uniforms.rainColor.value.copy(night).lerp(daylight,day);
      streaks.visible=splashes.visible=uniforms.rainLevel.value>.005;
    },
  };
}
