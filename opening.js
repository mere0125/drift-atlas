import * as THREE from "./vendor/three.min.js";

// A short illustrative camera flight; no geographic or weather data is encoded.
export function createOpening({ scene, camera, target, reducedMotion, mobile }) {
  const clouds = new THREE.Group();
  scene.add(clouds);
  const clock = { value: 0 };
  const reveal = { value: 1 };
  const geometry = new THREE.PlaneGeometry(1, 1);
  const cloudFragment = `
    varying vec2 vUv;
    uniform float clock;
    uniform float reveal;
    uniform float seed;
    uniform float proximity;
    float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float noise(vec2 p) {
      vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
        mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
    }
    float fbm(vec2 p) {
      float n=0., a=.55;
      for(int i=0;i<5;i++) { n+=a*noise(p); p=mat2(1.7,-1.2,1.2,1.7)*p; a*=.47; }
      return n;
    }
    void main() {
      vec2 p=(vUv-.5)*2.;
      float n=fbm(p*2.7+vec2(seed,clock*.025));
      float edge=1.-smoothstep(.35,1.2,length(p));
      float density=smoothstep(.23,.72,n)*edge;
      vec3 light=mix(vec3(.50,.66,.74),vec3(.96,.98,.98),smoothstep(.22,.7,n));
      float alpha=density*.88*reveal*proximity;
      if(alpha<.003) discard;
      gl_FragColor=vec4(light,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `;
  const layers = [
    [-26,116,135,240,115], [42,103,111,210,105],
    [-32,84,91,180,90], [36,64,70,155,78],
    [-26,45,48,125,65], [27,29,28,105,52],
    [-18,19,11,85,42], [29,12,-8,70,35],
  ];
  layers.forEach(([x,y,z,w,h], i) => {
    const material = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { clock, reveal, seed:{value:i*7.13}, proximity:{value:1} },
      vertexShader: "varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: cloudFragment,
    });
    const cloud = new THREE.Mesh(geometry, material);
    cloud.position.set(x,y,z); cloud.scale.set(w,h,1); clouds.add(cloud);
  });
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,122,150), new THREE.Vector3(-13,91,108),
    new THREE.Vector3(10,49,68), new THREE.Vector3(5,15,38),
    new THREE.Vector3(0,4,24),
  ]);
  const eye = new THREE.Vector3();
  let active = document.body.classList.contains("is-opening") && !reducedMotion;
  let elapsed = 0;

  function finish(settle = false) {
    active = false; clouds.visible = false;
    if (settle) { camera.position.set(0,4,24); target.set(0,mobile?0:1,mobile?-12:-70); }
    window.dispatchEvent(new CustomEvent("drift:opening-end"));
  }
  window.addEventListener("drift:opening-skip", () => finish(true));
  window.addEventListener("drift:opening-replay", () => {
    elapsed=0; active=!reducedMotion;
    if (!active) finish(true);
  });
  ["drift:search-open", "drift:opened", "drift:home"].forEach(name =>
    window.addEventListener(name, () => { if(active) finish(); }));
  if (!active) queueMicrotask(() => finish());

  return {
    update(dt) {
      clouds.visible = active;
      if (!active) return false;
      elapsed += dt;
      const t=Math.min(1,elapsed/5.8);
      const eased=t*t*(3-2*t);
      path.getPoint(eased,eye); camera.position.copy(eye);
      target.set(Math.sin(t*Math.PI)*-6,THREE.MathUtils.lerp(85,mobile?0:1,eased),THREE.MathUtils.lerp(-20,mobile?-12:-70,eased));
      clock.value=elapsed;
      reveal.value=1-THREE.MathUtils.smoothstep(t,.65,.97);
      for(const cloud of clouds.children) {
        cloud.quaternion.copy(camera.quaternion);
        cloud.material.uniforms.proximity.value=THREE.MathUtils.smoothstep(cloud.position.distanceTo(camera.position),3,23);
      }
      if(t===1) finish(true);
      return true;
    },
  };
}
