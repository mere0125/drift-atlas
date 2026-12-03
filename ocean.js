import * as THREE from "./vendor/three.min.js";
import { Water } from "./vendor/Water.js";
import { Sky } from "./vendor/Sky.js";
import { createAtlas, geoToWorld } from "./atlas-scene.js";
import { createAtmosphere } from "./atmosphere.js";
import { sampleSea, SEA_GLSL } from "./sea-motion.js?v=20261203";
import { createOpening } from "./opening.js?v=20261203-final";

const canvas = document.querySelector("#ocean-scene");
const reducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

try {
  const mobile = window.innerWidth < 700;
  const deviceRatio = window.devicePixelRatio || 1;
  let quality = "auto";
  let renderRatio = Math.min(deviceRatio, mobile ? 1.1 : 1.35);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(renderRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xcde6ec, 0.00048);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 18000);
  camera.position.set(0, 4, 24);
  const target = new THREE.Vector3(0, 1, -70);
  camera.lookAt(target);

  const sky = new Sky();
  sky.scale.setScalar(12000);
  sky.material.uniforms.turbidity.value = 2.6;
  sky.material.uniforms.rayleigh.value = 2.6;
  sky.material.uniforms.mieCoefficient.value = 0.004;
  sky.material.uniforms.mieDirectionalG.value = 0.83;
  const sun = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(61),
    THREE.MathUtils.degToRad(151),
  );
  sky.material.uniforms.sunPosition.value.copy(sun);

  scene.add(sky);

  const normals = new THREE.TextureLoader().load("assets/waternormals.jpg");
  normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
  function seaGeometry() {
    const rings = mobile ? 96 : 144,
      sectors = mobile ? 104 : 152;
    const positions = [],
      indices = [];
    for (let r = 0; r <= rings; r++) {
      const radius = Math.max(0.001, Math.pow(r / rings, 2.5) * 6000);
      for (let s = 0; s <= sectors; s++) {
        const angle = (s / sectors) * Math.PI * 2;
        positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      }
    }
    for (let r = 0; r < rings; r++)
      for (let s = 0; s < sectors; s++) {
        const a = r * (sectors + 1) + s,
          b = a + sectors + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  const water = new Water(seaGeometry(), {
    textureWidth: mobile ? 256 : 512,
    textureHeight: mobile ? 256 : 512,
    waterNormals: normals,
    sunDirection: sun,
    sunColor: 0xeafaff,
    waterColor: 0x118f9a,
    distortionScale: 2.7,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.material.uniforms.size.value = 5.1;
  const oceanOrigin = { value: new THREE.Vector2() };
  const trackTime = { value: 2.4 };
  const waveStrength = { value: 1.15 };
  let wantedWaveStrength = 1.15;
  water.material.uniforms.oceanOrigin = oceanOrigin;
  water.material.uniforms.waveStrength = waveStrength;
  water.material.fragmentShader = water.material.fragmentShader
    .replace("float rf0 = 0.3;", "float rf0 = 0.07;")
    .replace(
      "sunColor * diffuseLight * 0.3",
      "sunColor * diffuseLight * 0.055",
    );

  const waveGLSL = `
    vec3 seaPosition = position;
    vec2 seaXZ = (modelMatrix * vec4(position, 1.0)).xz - oceanOrigin;
    vec3 seaSample=sampleSea(seaXZ,time);
    vWaveHeight=seaSample.x;
    seaPosition.z+=vWaveHeight;
    vWaveSlope=seaSample.yz;
  `;
  water.material.vertexShader = water.material.vertexShader
    .replace(
      "uniform float time;",
      `uniform float time;\nuniform vec2 oceanOrigin;\nvarying float vWaveHeight;\nvarying vec2 vWaveSlope;\n${SEA_GLSL}`,
    )
    .replace(
      "mirrorCoord = modelMatrix * vec4( position, 1.0 );",
      `${waveGLSL}\n mirrorCoord = modelMatrix * vec4( seaPosition, 1.0 );`,
    )
    .replace(
      "modelViewMatrix * vec4( position, 1.0 )",
      "modelViewMatrix * vec4( seaPosition, 1.0 )",
    );
  water.material.fragmentShader = water.material.fragmentShader
    .replace(
      "varying vec4 worldPosition;",
      "varying vec4 worldPosition;\nuniform vec2 oceanOrigin;\nvarying float vWaveHeight;\nvarying vec2 vWaveSlope;",
    )
    .replace(
      "vec4 noise = getNoise( worldPosition.xz * size );",
      "vec2 localOcean=worldPosition.xz-oceanOrigin;\nvec4 noise=getNoise(localOcean*size);\nvec4 capillary=getNoise(localOcean*size*3.1+vec2(time*2.4,-time*1.1));",
    )
    .replace(
      "normalize( noise.xzy * vec3( 1.5, 1.0, 1.5 ) )",
      "normalize(noise.xzy*vec3(0.82,1.0,0.82)+capillary.xzy*vec3(0.22,0.0,0.22)+vec3(-vWaveSlope.x,0.0,-vWaveSlope.y)*1.1)",
    )
    .replace(
      "vec3 outgoingLight = albedo;",
      "float crest=smoothstep(0.42,1.08,vWaveHeight)*smoothstep(0.08,0.25,length(vWaveSlope));\nfloat lace=smoothstep(-0.12,0.4,noise.y);\nvec3 outgoingLight=mix(albedo,vec3(0.48,0.75,0.76),crest*lace*0.22);",
    );
  scene.add(water);

  const hemisphere = new THREE.HemisphereLight(0xcde9f1, 0x123d45, 2.3);
  scene.add(hemisphere);
  const sunlight = new THREE.DirectionalLight(0xe6f7ff, 3.8);
  sunlight.position.copy(sun).multiplyScalar(100);
  scene.add(sunlight);
  const atmosphere = createAtmosphere({ scene, sky, water, sun, sunlight, hemisphere, renderer });
  const opening = createOpening({ scene, camera, target, reducedMotion, mobile });

  // Simplified instrument: surface sphere, protective frame, electronics and antenna.
  const drifter = new THREE.Group();
  const orange = new THREE.MeshStandardMaterial({
    color: 0xe79532,
    roughness: 0.48,
    metalness: 0.08,
  });
  const pale = new THREE.MeshStandardMaterial({
    color: 0xd6dfd8,
    roughness: 0.38,
    metalness: 0.28,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0x45545b,
    roughness: 0.32,
    metalness: 0.7,
  });
  const blue = new THREE.MeshStandardMaterial({
    color: 0x153047,
    roughness: 0.2,
    metalness: 0.5,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.63, 32, 24), orange);
  body.scale.y = 0.8;
  drifter.add(body);
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.5, 0.15, 32),
    pale,
  );
  lid.position.y = 0.45;
  drifter.add(lid);
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.025, 1.48, 10),
    metal,
  );
  mast.position.y = 1.22;
  drifter.add(mast);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), pale);
  cap.position.y = 1.96;
  drifter.add(cap);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.022, 8, 40),
    metal,
  );
  ring.rotation.x = Math.PI / 2;
  drifter.add(ring);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const strut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.75, 8),
      metal,
    );
    strut.position.set(Math.cos(a) * 0.42, 0.33, Math.sin(a) * 0.42);
    strut.rotation.z = Math.cos(a) * 0.4;
    strut.rotation.x = Math.sin(a) * 0.4;
    drifter.add(strut);
  }
  const electronics = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.21, 0.27),
    blue,
  );
  electronics.position.set(0.2, 0.61, 0);
  drifter.add(electronics);
  drifter.position.set(mobile ? 4.5 : 7, 0, -1);
  scene.add(drifter);
  const seaSample = { height: 0, dx: 0, dz: 0 };
  const upright = new THREE.Vector3(0, 1, 0);
  const seaNormal = new THREE.Vector3();
  const floatOrientation = new THREE.Quaternion();

  const haloMaterial = new THREE.MeshBasicMaterial({
    color: 0xdce5d9,
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.74, 0.78, 80).rotateX(-Math.PI / 2),
    haloMaterial,
  );
  haloMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.trackTime = trackTime;
    shader.uniforms.waveStrength = waveStrength;
    shader.uniforms.oceanOrigin = oceanOrigin;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float trackTime;\nuniform vec2 oceanOrigin;\n${SEA_GLSL}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vec2 localOcean=(modelMatrix*vec4(position,1.0)).xz-oceanOrigin;
        transformed.y=sampleSea(localOcean,trackTime).x+0.035;`);
  };
  scene.add(halo);

  const pathGroup = new THREE.Group();
  const recordedTime = { value: 0 },
    surfaceTrail = { value: 1 };
  const trailWindow = { value: 14 * 86400 };
  const routeColorMode = { value: 0 };
  const baseRouteColor = { value: new THREE.Color(0xffe2a6) };
  const temperatureStops = [new THREE.Color(0x7fb7e3), new THREE.Color(0xd9dfce), new THREE.Color(0xf2a386)];
  const missingTemperature = new THREE.Color(0x98a5a7);
  function temperatureColor(value) {
    if (!Number.isFinite(value)) return missingTemperature;
    const ratio = THREE.MathUtils.clamp(value / 33, 0, 1) * 2;
    const index = Math.min(1, Math.floor(ratio));
    return temperatureStops[index].clone().lerp(temperatureStops[index + 1], ratio - index);
  }
  const yearStart = Date.UTC(2024, 0, 1) / 1000;
  scene.add(pathGroup);
  const atlas = createAtlas({ scene, camera, canvas });
  let searching = false,
    atlasYaw = 0,
    atlasPitch = mobile ? 1.36 : 0.78,
    atlasZoom = 1;
  let drag = null;
  let surfaceOrbit = false,
    surfaceYaw = 0,
    surfacePitch = 0.12,
    surfaceDistance = 18;
  const touches = new Map();
  let pinchDistance = null;
  let rows = [],
    points = [],
    selectedIndex = 0,
    view = "surface",
    paused = reducedMotion,
    following = false;
  let pointer = { x: 0, y: 0 },
    elapsed = 0,
    last = 0,
    routeId = null;
  const wantedPosition = new THREE.Vector3();
  const wantedTarget = new THREE.Vector3();
  const displayPosition = new THREE.Vector3();
  const cameraShift = new THREE.Vector3();
  const followAnchor = new THREE.Vector3();
  const previousAnchor = new THREE.Vector3();
  let reframing = false;
  const orbitOffset = new THREE.Vector3();
  const screenPosition = new THREE.Vector3();
  const tagOffset = new THREE.Vector3(0.7, 1.2, 0);
  const motionStart = new THREE.Vector3();
  let motionStarted = 0;
  let motionDuration = 0;
  let motionFromTime = 0;
  let tagLabel = "Recorded position";
  let frameCount = 0;
  let frameTotal = 0;
  const tag = document.querySelector("#scene-tag");
  let tagWidth = 0;
  window.addEventListener("resize", () => { tagWidth = 0; });

  function updateMotion(now) {
    if (!points.length) return;
    const point = points[selectedIndex];
    const progress = motionDuration ? Math.min(1, (now - motionStarted) / motionDuration) : 1;
    displayPosition.copy(motionStart).lerp(point, progress);
    recordedTime.value = motionFromTime + (point.recordedTime - motionFromTime) * progress;
    const label = progress < 1 ? "Between recorded positions" : "Recorded position";
    if (label !== tagLabel) {
      tagLabel = label;
      tag.textContent = label;
      tagWidth = 0;
    }
  }

  function disposePaths() {
    while (pathGroup.children.length) {
      const child = pathGroup.children[0];
      child.geometry.dispose();
      child.material.dispose();
      pathGroup.remove(child);
    }
  }

  function setRoute(detail) {
    previousAnchor.copy(followAnchor);
    updateMotion(performance.now());
    const previousPoint = points.length ? displayPosition.clone() : null;
    const newRoute = routeId !== detail.id;
    if (newRoute) {
      surfaceOrbit = false;
      routeId = detail.id;
      rows = detail.rows;
      points = rows.map((row) => {
        const point = geoToWorld(row.longitude, row.latitude, 2.1);
        point.recordedTime = row.time.getTime() / 1000 - yearStart;
        point.sst = row.sst;
        return point;
      });
      disposePaths();
      let segment = [];
      function addSegment() {
        if (segment.length > 1) {
          const surfacePoints = [segment[0]];
          const observationTimes = [segment[0].recordedTime];
          const colours = temperatureColor(segment[0].sst).toArray();
          for (let i = 1; i < segment.length; i++) {
            const a = segment[i - 1],
              b = segment[i],
              steps = Math.max(1, Math.ceil(a.distanceTo(b) / 0.8));
            for (let j = 1; j <= steps; j++) {
              surfacePoints.push(a.clone().lerp(b, j / steps));
              observationTimes.push(
                a.recordedTime +
                  ((b.recordedTime - a.recordedTime) * j) / steps,
              );
              const temperature = Number.isFinite(a.sst) && Number.isFinite(b.sst)
                ? a.sst + (b.sst - a.sst) * j / steps
                : null;
              colours.push(...temperatureColor(temperature).toArray());
            }
          }
          const geometry = new THREE.BufferGeometry().setFromPoints(
            surfacePoints,
          );
          geometry.setAttribute(
            "recordedTime",
            new THREE.Float32BufferAttribute(observationTimes, 1),
          );
          geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
          const material = new THREE.LineBasicMaterial({
            color: 0xffffff,
            vertexColors: true,
            toneMapped: false,
            transparent: true,
            opacity: 0.94,
          });
          material.onBeforeCompile = (shader) => {
            shader.uniforms.trackTime = trackTime;
            shader.uniforms.waveStrength = waveStrength;
            shader.uniforms.oceanOrigin = oceanOrigin;
            shader.uniforms.activeRecordedTime = recordedTime;
            shader.uniforms.surfaceTrail = surfaceTrail;
            shader.uniforms.trailWindow = trailWindow;
            shader.uniforms.routeColorMode = routeColorMode;
            shader.uniforms.baseRouteColor = baseRouteColor;
            shader.vertexShader = shader.vertexShader
              .replace(
                "#include <common>",
                `#include <common>\nuniform float trackTime;\nuniform vec2 oceanOrigin;\nattribute float recordedTime;\nvarying float vRecordedTime;\n${SEA_GLSL}`,
              )
              .replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>
              vRecordedTime=recordedTime;
              transformed.y=sampleSea(position.xz-oceanOrigin,trackTime).x+.05;`,
              );
            shader.fragmentShader = shader.fragmentShader
              .replace(
                "void main() {",
                `uniform float activeRecordedTime;
              uniform float surfaceTrail;
              uniform float trailWindow;
              uniform float routeColorMode;
              uniform vec3 baseRouteColor;
              varying float vRecordedTime;
              void main() {
                if(surfaceTrail>0.5&&(vRecordedTime>activeRecordedTime||vRecordedTime<activeRecordedTime-trailWindow))discard;`,
              )
              .replace(
                "#include <color_fragment>",
                "#include <color_fragment>\ndiffuseColor.rgb=mix(baseRouteColor,diffuseColor.rgb,routeColorMode);\nif(vRecordedTime>activeRecordedTime)diffuseColor.a*=0.18;",
              );
          };
          pathGroup.add(new THREE.Line(geometry, material));
        }
        segment = [];
      }
      points.forEach((p, i) => {
        if (i > 0 && rows[i].time - rows[i - 1].time > 43200000) addSegment();
        segment.push(p);
      });
      addSegment();
    }
    selectedIndex = detail.index;
    motionStarted = performance.now();
    motionDuration = newRoute || reducedMotion ? 0 : detail.transitionMs || 0;
    motionStart.copy(motionDuration && previousPoint ? previousPoint : points[selectedIndex]);
    motionFromTime = motionDuration ? recordedTime.value : points[selectedIndex].recordedTime;
    updateMotion(motionStarted);
    following = true;
    if (newRoute) oceanOrigin.value.set(displayPosition.x, displayPosition.z);
    if (newRoute || !detail.transitionMs) {
      followAnchor.set(displayPosition.x, 0, displayPosition.z);
      reframing = false;
    }
    if (newRoute && points.length && view === "surface") {
      const focus = points[selectedIndex] || points[0];
      camera.position.set(focus.x - 3.2, 3.8, focus.z + 18);
      target.set(focus.x + (mobile ? -1.3 : 1), mobile ? 0 : 0.9, focus.z - (mobile ? 8 : 34));
    } else if (
      !newRoute &&
      !detail.transitionMs &&
      previousPoint &&
      points[selectedIndex] &&
      view === "surface"
    ) {
      cameraShift.copy(followAnchor).sub(previousAnchor);
      cameraShift.y = 0;
      camera.position.add(cameraShift);
      target.add(cameraShift);
    }
  }

  window.addEventListener("drift:position", (event) => setRoute(event.detail));
  window.addEventListener("drift:results", (event) =>
    atlas.setResults(event.detail),
  );
  window.addEventListener("drift:search-marker", (event) =>
    atlas.setSearch(event.detail.center, event.detail.radiusKm),
  );
  window.addEventListener("drift:selection", (event) =>
    atlas.setSelected(event.detail.id),
  );
  window.addEventListener("drift:pending", () => atlas.setPending());
  window.addEventListener("drift:search-open", () => {
    searching = true;
    atlas.setSearching(true);
    setView("above");
  });
  window.addEventListener("drift:search-close", () => {
    searching = false;
    atlas.setSearching(false);
    setView("surface");
  });
  if (window.driftAtlasSnapshot) atlas.setResults(window.driftAtlasSnapshot);
  if (document.body.classList.contains("is-searching")) {
    searching = true;
    atlas.setSearching(true);
    setView("above");
  }
  canvas.addEventListener("pointerdown", (event) => {
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.size > 1) {
      drag = null;
      pinchDistance = null;
      return;
    }
    drag = { x: event.clientX, y: event.clientY, moved: 0 };
    canvas.style.cursor = "grabbing";
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (touches.has(event.pointerId))
      touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance && distance > 0) {
        if (view === "above")
          atlasZoom = THREE.MathUtils.clamp(
            (atlasZoom * pinchDistance) / distance,
            0.6,
            2.2,
          );
        else {
          surfaceOrbit = true;
          surfaceDistance = THREE.MathUtils.clamp(
            (surfaceDistance * pinchDistance) / distance,
            8,
            70,
          );
        }
      }
      pinchDistance = distance;
      return;
    }
    if (!drag) return;
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved > 5) {
      if (view === "above") {
        atlasYaw -= dx * 0.004;
        atlasPitch = THREE.MathUtils.clamp(atlasPitch + dy * 0.003, 0.55, 1.47);
      } else {
        surfaceOrbit = true;
        surfaceYaw -= dx * 0.005;
        surfacePitch = THREE.MathUtils.clamp(
          surfacePitch + dy * 0.003,
          0.06,
          0.78,
        );
      }
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (drag && drag.moved < 6) atlas.pick(event);
    drag = null;
    canvas.style.cursor = view === "above" ? "crosshair" : "grab";
    touches.delete(event.pointerId);
    pinchDistance = null;
    if (canvas.hasPointerCapture(event.pointerId))
      canvas.releasePointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointercancel", (event) => {
    drag = null;
    touches.delete(event.pointerId);
    pinchDistance = null;
  });
  document.querySelector("#atlas-zoom-in").addEventListener("click", () => {
    atlasZoom = Math.max(0.6, atlasZoom * 0.8);
  });
  document.querySelector("#atlas-zoom-out").addEventListener("click", () => {
    atlasZoom = Math.min(2.2, atlasZoom * 1.25);
  });
  document.querySelector("#atlas-reset").addEventListener("click", () => {
    atlasYaw = 0;
    atlasPitch = mobile ? 1.36 : 0.78;
    atlasZoom = 1;
  });
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      if (view === "above")
        atlasZoom = THREE.MathUtils.clamp(
          atlasZoom * Math.exp(event.deltaY * 0.001),
          0.6,
          2.2,
        );
      else {
        surfaceOrbit = true;
        surfaceDistance = THREE.MathUtils.clamp(
          surfaceDistance * Math.exp(event.deltaY * 0.001),
          8,
          70,
        );
      }
    },
    { passive: false },
  );
  window.addEventListener("drift:home", () => {
    following = false;
    pathGroup.visible = false;
    routeId = null;
    if (searching) setView("above");
  });
  document.querySelector("#view-surface").addEventListener("click", () => {
    setView("surface");
    if (searching) window.dispatchEvent(new CustomEvent("drift:exit-atlas"));
  });
  document.querySelector("#view-above").addEventListener("click", () => {
    setView("above");
    if (!following && !searching)
      window.dispatchEvent(new CustomEvent("drift:enter-atlas"));
  });
  function setView(next) {
    view = next;
    if (view === "surface" && following) {
      followAnchor.set(displayPosition.x, 0, displayPosition.z);
      reframing = false;
    }
    surfaceTrail.value = view === "surface" ? 1 : 0;
    document.querySelector("#trail-scope").textContent =
      view === "surface"
        ? `Waterline trail: previous ${trailWindow.value / 86400} days.`
        : "Full visible 2024 regional record.";
    document.querySelector("#trail-days").disabled = view !== "surface";
    canvas.style.cursor = view === "above" ? "crosshair" : "grab";
    document.body.classList.toggle("is-above", view === "above");
    document
      .querySelector("#view-surface")
      .classList.toggle("is-active", view === "surface");
    document
      .querySelector("#view-above")
      .classList.toggle("is-active", view === "above");
    document
      .querySelector("#view-surface")
      .setAttribute("aria-pressed", String(view === "surface"));
    document
      .querySelector("#view-above")
      .setAttribute("aria-pressed", String(view === "above"));
  }
  const pauseButton = document.querySelector("#pause-ocean");
  function describeWaveMotion() {
    pauseButton.setAttribute("aria-pressed", String(!paused));
    pauseButton.textContent = paused ? "Waves off" : "Waves on";
    pauseButton.setAttribute(
      "aria-label",
      paused ? "Waves off - start wave animation" : "Waves on - pause wave animation",
    );
  }
  describeWaveMotion();
  pauseButton.addEventListener("click", () => {
    paused = !paused;
    describeWaveMotion();
  });
  document.querySelector("#wave-motion").addEventListener("change", (event) => {
    wantedWaveStrength = Number(event.target.value);
  });
  window.addEventListener(
    "pointermove",
    (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize, { passive: true });
  document.querySelector("#trail-days").addEventListener("change", (event) => {
    trailWindow.value = Number(event.target.value) * 86400;
    setView(view);
  });
  document.querySelector("#route-color").addEventListener("change", (event) => {
    const temperature = event.target.value === "temperature";
    routeColorMode.value = temperature ? 1 : 0;
    document.body.classList.toggle("temperature-mode", temperature);
    document.querySelector("#temperature-legend").hidden = !temperature;
  });
  document.querySelector("#render-quality").addEventListener("change", (event) => {
    quality = event.target.value;
    renderRatio = Math.min(deviceRatio, quality === "detail" ? 1.6 : quality === "smooth" ? 1 : mobile ? 1.1 : 1.35);
    renderer.setPixelRatio(renderRatio);
    frameCount = 0;
    frameTotal = 0;
    resize();
  });
  resize();

  function animate(now) {
    requestAnimationFrame(animate);
    const frameMs = last ? now - last : 0;
    const dt = Math.min(frameMs / 1000, 0.05);
    last = now;
    if (document.hidden) return;
    if (quality === "auto" && frameMs > 0 && frameMs < 250) {
      frameTotal += frameMs;
      frameCount += 1;
      if (frameCount >= 150) {
        if (frameTotal / frameCount > 27 && renderRatio > 1) {
          renderRatio = Math.max(1, renderRatio * 0.88);
          renderer.setPixelRatio(renderRatio);
          resize();
        }
        frameTotal = 0;
        frameCount = 0;
      }
    }
    if (!paused) elapsed += dt;
    waveStrength.value = THREE.MathUtils.lerp(waveStrength.value, wantedWaveStrength,
      paused || reducedMotion ? 1 : 1 - Math.exp(-dt * 3));
    const t = elapsed;
    water.material.uniforms.time.value = t + 2.4;
    trackTime.value = t + 2.4;
    atmosphere.update(dt, t);
    pathGroup.visible = following && !searching;
    atlas.showAbove(view === "above");
    drifter.visible = !searching;
    halo.visible = !searching;
    let focus;
    if (following && points.length) {
      updateMotion(now);
      focus = displayPosition;
      drifter.position.x = focus.x;
      drifter.position.z = focus.z;
    } else {
      drifter.position.x = mobile ? 4.5 : 7;
      drifter.position.z = -1;
      focus = drifter.position;
    }
    // Keep dense geometry near the instrument, but anchor the wave field to
    // the start of this route so drift remains visible relative to the sea.
    water.position.set(drifter.position.x, 0, drifter.position.z);
    sampleSea(drifter.position.x - oceanOrigin.value.x,
      drifter.position.z - oceanOrigin.value.y, trackTime.value, seaSample, waveStrength.value);
    drifter.position.y = seaSample.height + 0.03;
    seaNormal.set(-seaSample.dx, 1, -seaSample.dz).normalize();
    floatOrientation.setFromUnitVectors(upright, seaNormal);
    drifter.quaternion.slerp(floatOrientation, reducedMotion ? 1 : 1 - Math.exp(-dt * 6));
    halo.position.set(
      drifter.position.x,
      0,
      drifter.position.z,
    );
    if (following && view === "surface") {
      previousAnchor.copy(followAnchor);
      const limit = (mobile ? 0.85 : 6) *
        (surfaceOrbit ? Math.min(1, surfaceDistance / 18) : 1);
      let separation = Math.hypot(focus.x - followAnchor.x, focus.z - followAnchor.z);
      if (separation > limit) reframing = true;
      if (reframing) {
        followAnchor.lerp(focus, reducedMotion ? 1 : 1 - Math.exp(-dt * 0.8));
        followAnchor.y = 0;
        separation = Math.hypot(focus.x - followAnchor.x, focus.z - followAnchor.z);
        const maximum = limit * 1.1;
        if (separation > maximum) {
          const remaining = maximum / separation;
          followAnchor.x = focus.x + (followAnchor.x - focus.x) * remaining;
          followAnchor.z = focus.z + (followAnchor.z - focus.z) * remaining;
        }
        if (separation < limit * 0.3) reframing = false;
      }
      cameraShift.copy(followAnchor).sub(previousAnchor);
      cameraShift.y = 0;
      camera.position.add(cameraShift);
      target.add(cameraShift);
    }
    if (view === "above") {
      const distance = (mobile ? 680 : 285) * atlasZoom;
      wantedTarget.set(0, 0, mobile ? 75 : 0);
      wantedPosition
        .copy(wantedTarget)
        .add(
          orbitOffset.set(
            Math.sin(atlasYaw) * Math.cos(atlasPitch) * distance,
            Math.sin(atlasPitch) * distance,
            Math.cos(atlasYaw) * Math.cos(atlasPitch) * distance,
          ),
        );
    } else if (surfaceOrbit) {
      const framing = following ? followAnchor : focus;
      wantedTarget.set(framing.x, 0.4, framing.z);
      wantedPosition
        .copy(wantedTarget)
        .add(
          orbitOffset.set(
            Math.sin(surfaceYaw) * Math.cos(surfacePitch) * surfaceDistance,
            Math.sin(surfacePitch) * surfaceDistance + 1.4,
            Math.cos(surfaceYaw) * Math.cos(surfacePitch) * surfaceDistance,
          ),
        );
    } else if (following) {
      wantedPosition.set(
        followAnchor.x - 3.2 + pointer.x * 0.5,
        3.8 - pointer.y * 0.2,
        followAnchor.z + 18,
      );
      wantedTarget.set(
        followAnchor.x + (mobile ? -1.3 : 1),
        mobile ? 0 : 0.9,
        followAnchor.z - (mobile ? 8 : 34),
      );
    } else {
      wantedPosition.set(pointer.x * 0.6, 4 - pointer.y * 0.22, 24);
      wantedTarget.set(pointer.x * 0.8, mobile ? 0 : 1, mobile ? -12 : -70);
    }
    const smoothing = reducedMotion ? 1 : 1 - Math.exp(-dt * 2.0);
    if (!opening.update(dt)) {
      camera.position.lerp(wantedPosition, smoothing);
      target.lerp(wantedTarget, smoothing);
    }
    camera.lookAt(target);
    if (following && view === "above") drifter.scale.setScalar(2.2);
    else drifter.scale.setScalar(1);
    renderer.render(scene, camera);
    screenPosition.copy(drifter.position).add(tagOffset).project(camera);
    if (tag) {
      if (!searching && !tagWidth) tagWidth = tag.offsetWidth || 180;
      const x = Math.max(16, Math.min(window.innerWidth - tagWidth - 16,
        (screenPosition.x * 0.5 + 0.5) * window.innerWidth + 12));
      const y = (-screenPosition.y * 0.5 + 0.5) * window.innerHeight;
      tag.style.transform = `translate3d(${x}px,${y}px,0)`;
      tag.style.opacity = !searching && screenPosition.z < 1 ? "1" : "0";
    }
  }
  requestAnimationFrame(animate);
} catch (error) {
  console.warn(
    "The animated ocean is unavailable; archive search still works.",
    error,
  );
  document.querySelector(".scene-controls").hidden = true;
  document.body.classList.add("no-webgl");
  document.querySelector(".flat-chart").open = true;
  window.dispatchEvent(new CustomEvent("drift:opening-unavailable"));
}
