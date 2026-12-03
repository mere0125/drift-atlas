import * as THREE from "./vendor/three.min.js";
import { SEA_GLSL } from "./sea-motion.js?v=20261203";

// A viewer-local visual atmosphere, independent of the NOAA record.
export function createRain({ scene, camera, water, mobile }) {
  const uniforms = {
    weatherTime: { value: 0 },
    seaTime: { value: 2.4 },
    rainLevel: { value: 0 },
    fallDistance: { value: 0 },
    viewSize: { value: new THREE.Vector2() },
    rainAnchor: { value: new THREE.Vector3() },
    rainColor: { value: new THREE.Color(0xb7d8de) },
    weatherAnchor: { value: new THREE.Vector2() },
    oceanOrigin: water.material.uniforms.oceanOrigin,
    waveStrength: water.material.uniforms.waveStrength,
  };
  const count = mobile ? 850 : 1800;
  const streakGeometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1));
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  streakGeometry.setAttribute("rainSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  streakGeometry.instanceCount = count;
  const streakMaterial = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 rainSeed;
      uniform float seaTime, rainLevel, fallDistance;
      uniform vec3 rainAnchor;
      uniform vec2 oceanOrigin, viewSize;
      varying vec2 dropUV;
      varying float dropAlpha;
      ${SEA_GLSL}
      void main() {
        dropUV = uv;
        // A nearby volume follows the eye up into the chart view.
        float height = fract(rainSeed.y - fallDistance * (.88 + .24 * rainSeed.x) / 32.) * 32.;
        vec2 horizontal = rainAnchor.xz + (rainSeed.xz - .5) * 38.;
        float lean = mix(.17, .35, rainLevel);
        horizontal.x -= (height - 16.) * lean;
        float sea = sampleSea(horizontal - oceanOrigin, seaTime).x;
        float base = max(sea, rainAnchor.y - 16.);
        vec3 head = vec3(horizontal.x, base + height, horizontal.y);
        float streakLength = mix(.33, .86, rainLevel) * (.65 + .65 * rainSeed.z);
        vec3 tail = head + vec3(-lean, 1., -.06) * streakLength;
        vec4 headEye = viewMatrix * vec4(head, 1.);
        vec4 headClip = projectionMatrix * headEye;
        vec4 tailClip = projectionMatrix * viewMatrix * vec4(tail, 1.);
        if (min(headClip.w, tailClip.w) < .45) {
          gl_Position = vec4(2., 2., 2., 1.);
          dropAlpha = 0.;
          return;
        }
        // Width stays legible on Retina screens, including in the overhead view.
        vec2 delta = (tailClip.xy / tailClip.w - headClip.xy / headClip.w) * viewSize;
        vec2 side = vec2(-delta.y, delta.x) / max(length(delta), .01);
        vec4 clip = mix(headClip, tailClip, uv.y);
        float halfWidth = mix(1.45, .90, smoothstep(3., 22., headClip.w));
        clip.xy += side * (uv.x * 2. - 1.) * halfWidth * 2. / viewSize * clip.w;
        gl_Position = clip;
        float density = smoothstep(rainSeed.w - .055, rainSeed.w + .055, rainLevel);
        float distanceFade = 1. - smoothstep(16., 42., length(headEye.xyz)) * .55;
        dropAlpha = density * smoothstep(0., .2, rainLevel) * distanceFade * (.60 + .30 * rainSeed.z);
        dropAlpha *= smoothstep(0., .35, height) * smoothstep(0., .8, 32. - height);
      }`,
    fragmentShader: `
      uniform vec3 rainColor;
      varying vec2 dropUV;
      varying float dropAlpha;
      void main() {
        float offset = abs(dropUV.x * 2. - 1.);
        float profile = (1. - smoothstep(.38, 1., offset)) * (1. - smoothstep(.16, 1., dropUV.y));
        // A faint refracted edge also defines drops against a bright overcast sky.
        vec3 tint = mix(rainColor, rainColor * .20, smoothstep(.30, .80, offset));
        gl_FragColor = vec4(tint, profile * dropAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const streaks = new THREE.Mesh(streakGeometry, streakMaterial);
  streaks.frustumCulled = false;
  streaks.renderOrder = 4;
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
        splashAlpha=(1.-age)*.57*step(splashSeed.w,rainLevel)*smoothstep(0.,.24,rainLevel);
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
  const daylight = new THREE.Color(0xe6f8fa), night = new THREE.Color(0xa5c7d6);
  const lookDirection = new THREE.Vector3();
  let lastTime = 0;
  return {
    update(dt,time,level,day) {
      const ease=1-Math.exp(-dt*2.4);
      uniforms.rainLevel.value=THREE.MathUtils.lerp(uniforms.rainLevel.value,level,ease);
      const travel = (time - lastTime) * THREE.MathUtils.lerp(9, 19, uniforms.rainLevel.value);
      lastTime = time;
      streaks.visible = splashes.visible = uniforms.rainLevel.value > .005;
      if (!streaks.visible) return;
      uniforms.fallDistance.value += travel;
      uniforms.viewSize.value.set(window.innerWidth, window.innerHeight);
      camera.getWorldDirection(lookDirection);
      uniforms.rainAnchor.value.copy(camera.position).addScaledVector(lookDirection, 14);
      uniforms.weatherTime.value=time;uniforms.seaTime.value=time+2.4;
      uniforms.weatherAnchor.value.set(camera.position.x,camera.position.z);
      uniforms.rainColor.value.copy(night).lerp(daylight,day);
    },
  };
}
