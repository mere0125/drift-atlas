import * as THREE from "./vendor/three.min.js";
import { createRain } from "./weather.js?v=20261203-rain2";

// SunCalc 1.9 uses radians and measures azimuth westwards from south.
// The scene's north is -Z, matching its Mercator chart.
function celestialDirection(position) {
  const horizontal = Math.cos(position.altitude);
  return new THREE.Vector3(
    -Math.sin(position.azimuth) * horizontal,
    Math.sin(position.altitude),
    Math.cos(position.azimuth) * horizontal,
  );
}

export function createAtmosphere({ scene, sky, water, sun, sunlight, hemisphere, renderer, camera, mobile }) {
  const uniforms = sky.material.uniforms;
  uniforms.cloudTime = { value: 0 };
  uniforms.sceneDaylight = { value: 1 };
  uniforms.cloudCover = { value: 0.63 };
  uniforms.rainShade = { value: 0 };
  uniforms.moonDirection = { value: new THREE.Vector3(0, -1, 0) };
  uniforms.moonBrightness = { value: 0 };
  water.material.uniforms.sceneDaylight = uniforms.sceneDaylight;
  water.material.fragmentShader = water.material.fragmentShader
    .replace("uniform float time;", "uniform float time;\nuniform float sceneDaylight;")
    .replace("vec3( 0.1 ) + reflectionSample", "vec3(mix(0.004,0.1,sceneDaylight)) + reflectionSample")
    .replace("vec3(0.48,0.75,0.76)", "mix(vec3(0.016,0.035,0.06),vec3(0.48,0.75,0.76),sceneDaylight)");

  sky.material.fragmentShader = sky.material.fragmentShader
    .replace("void main() {", `
      uniform float cloudTime;
      uniform float sceneDaylight;
      uniform float cloudCover;
      uniform float rainShade;
      uniform vec3 moonDirection;
      uniform float moonBrightness;
      float hashCloud(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noiseCloud(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.0-2.0*f);
        return mix(mix(hashCloud(i),hashCloud(i+vec2(1.,0.)),f.x),mix(hashCloud(i+vec2(0.,1.)),hashCloud(i+vec2(1.,1.)),f.x),f.y);
      }
      float fbmCloud(vec2 p) {
        float value=0.0, amplitude=0.5;
        for(int i=0;i<5;i++) { value+=amplitude*noiseCloud(p);p=mat2(1.6,-1.2,1.2,1.6)*p;amplitude*=0.5; }
        return value;
      }
      void main() {
    `)
    .replace("gl_FragColor = vec4( retColor, 1.0 );", `
      float elevation=max(direction.y,0.0);
      vec3 daylight=mix(vec3(0.50,0.76,0.83),vec3(0.015,0.16,0.43),pow(elevation,0.48));
      float horizon=pow(1.0-elevation,6.0);
      float lowSun=exp(-abs(vSunDirection.y)*13.0);
      float towardsSun=pow(max(dot(normalize(direction.xz),normalize(vSunDirection.xz)),0.0),3.0);
      daylight=mix(daylight,vec3(1.08,0.42,0.20),lowSun*horizon*(0.30+0.60*towardsSun));
      vec3 night=mix(vec3(0.018,0.052,0.085),vec3(0.0015,0.004,0.017),pow(elevation,0.4));
      retColor=mix(night,daylight,sceneDaylight);
      float sunDisk=smoothstep(0.99994,0.99997,dot(direction,vSunDirection));
      retColor+=vec3(7.0,5.8,3.6)*sunDisk*smoothstep(-0.025,0.01,vSunDirection.y);
      retColor+=vec3(0.20,0.23,0.20)*pow(max(dot(direction,vSunDirection),0.0),18.0)*sceneDaylight;

      // A restrained illustrative star field, not a chart of constellations.
      vec2 starUV=vec2(atan(direction.z,direction.x),asin(clamp(direction.y,-1.0,1.0)))*210.0;
      vec2 starCell=floor(starUV);
      vec2 starPoint=vec2(hashCloud(starCell+2.0),hashCloud(starCell+7.0));
      float starDistance=length(fract(starUV)-starPoint);
      float star=smoothstep(0.065,0.0,starDistance)*step(0.988,hashCloud(starCell));
      retColor+=vec3(0.62,0.76,0.95)*star*(1.0-sceneDaylight)*smoothstep(0.06,0.24,direction.y);

      // The moon position is calculated; its slightly enlarged disk is illustrative.
      vec3 moonRight=normalize(cross(moonDirection,vec3(0.,1.,0.)));
      vec3 moonUp=normalize(cross(moonRight,moonDirection));
      vec2 moonUV=vec2(dot(direction,moonRight),dot(direction,moonUp))/0.006;
      float moonRadius=length(moonUV);
      vec3 moonNormal=normalize(moonRight*moonUV.x+moonUp*moonUV.y-moonDirection*sqrt(max(0.0,1.0-dot(moonUV,moonUV))));
      float moonLit=smoothstep(-0.10,0.12,dot(moonNormal,vSunDirection));
      float moonDisk=(1.0-smoothstep(0.90,1.0,moonRadius))*step(0.0,dot(direction,moonDirection));
      retColor+=vec3(0.80,0.87,0.95)*moonDisk*moonLit*moonBrightness;

      vec2 cloudUV=direction.xz/max(direction.y+0.23,0.06)*1.8;
      cloudUV.x+=cloudTime*0.003;
      float cloud=fbmCloud(cloudUV+vec2(9.4,2.7));
      float detail=fbmCloud(cloudUV*3.0+4.0);
      float coverage=smoothstep(cloudCover,cloudCover+0.24,cloud+detail*0.13)*smoothstep(0.01,0.2,direction.y)*0.87;
      vec3 cloudDay=mix(vec3(0.55,0.69,0.76),vec3(1.30,1.40,1.39),smoothstep(0.48,0.78,cloud));
      cloudDay=mix(cloudDay,vec3(0.78,0.43,0.33),lowSun*0.45);
      vec3 cloudNight=mix(vec3(0.012,0.026,0.043),vec3(0.055,0.078,0.11),cloud);
      retColor=mix(retColor,mix(cloudNight,cloudDay,sceneDaylight),coverage);
      vec3 rainSky=mix(vec3(.009,.023,.039),vec3(.20,.30,.34),sceneDaylight);
      retColor=mix(retColor,rainSky,rainShade*.68);
      gl_FragColor=vec4(retColor,1.0);
    `);

  const defaultSun = sun.clone();
  let targetSun = defaultSun.clone();
  let targetMoon = new THREE.Vector3(0, -1, 0);
  let targetDaylight = 1;
  let targetMoonBrightness = 0;
  let followDaylight = true;
  let selectedRow = null;
  const weatherSelect = document.querySelector("#sky-mood");
  let mood;
  const currentSun = defaultSun.clone();
  const skyNight = new THREE.Color(0x152b40);
  const skyDay = new THREE.Color(0xcde6ec);
  const waterNight = new THREE.Color(0x032438);
  const waterDay = new THREE.Color(0x118f9a);
  const lightNight = new THREE.Color(0x718ebd);
  const lightDay = new THREE.Color(0xe6f7ff);
  const lightWarm = new THREE.Color(0xffbf83);
  const wetSky = new THREE.Color(0x71949f);
  const wetWater = new THREE.Color(0x164d5b);
  const rain = createRain({scene,camera,water,mobile});
  const button = document.querySelector("#recorded-light");
  const note = document.querySelector("#journey-light");
  function readWeather() {
    mood = weatherSelect.value;
    document.body.classList.toggle("has-rain", mood === "rain" || mood === "heavy-rain");
  }
  weatherSelect.addEventListener("change", readWeather);
  readWeather();

  function chooseLight() {
    if (!selectedRow || !followDaylight || !window.SunCalc) {
      targetSun.copy(defaultSun);
      targetDaylight = 1;
      targetMoonBrightness = 0;
      note.textContent = selectedRow ? "Daylight view" : "";
      return;
    }
    const { time, latitude, longitude } = selectedRow;
    const solar = window.SunCalc.getPosition(time, latitude, longitude);
    const lunar = window.SunCalc.getMoonPosition(time, latitude, longitude);
    const fraction = window.SunCalc.getMoonIllumination(time).fraction;
    targetSun.copy(celestialDirection(solar));
    targetMoon.copy(celestialDirection(lunar));
    const degrees = THREE.MathUtils.radToDeg(solar.altitude);
    targetDaylight = THREE.MathUtils.smoothstep(degrees, -12, 6);
    targetMoonBrightness = THREE.MathUtils.smoothstep(lunar.altitude, -0.02, 0.08) * (1 - targetDaylight) * Math.sqrt(fraction);
    const phase = degrees >= 0 ? "Daylight" : degrees > -6 ? "Twilight" : "Night";
    note.textContent = `${phase} at this position`;
    note.title = "Sunlight calculated from this record’s UTC time and geographic position. Clouds and waves are illustrative.";
  }

  button.addEventListener("click", () => {
    followDaylight = !followDaylight;
    button.setAttribute("aria-pressed", String(followDaylight));
    button.textContent = followDaylight ? "Follow daylight" : "Daylight view";
    chooseLight();
  });
  window.addEventListener("drift:position", (event) => {
    selectedRow = event.detail.rows[event.detail.index];
    chooseLight();
  });
  window.addEventListener("drift:search-open", () => {
    selectedRow = null;
    chooseLight();
  });
  window.addEventListener("drift:home", () => {
    selectedRow = null;
    chooseLight();
  });

  return {
    update(dt, elapsed) {
      const ease = 1 - Math.exp(-dt * 3);
      currentSun.lerp(targetSun, ease).normalize();
      sun.copy(currentSun);
      uniforms.sunPosition.value.copy(currentSun);
      uniforms.moonDirection.value.lerp(targetMoon, ease).normalize();
      uniforms.moonBrightness.value = THREE.MathUtils.lerp(uniforms.moonBrightness.value, targetMoonBrightness, ease);
      uniforms.sceneDaylight.value = THREE.MathUtils.lerp(uniforms.sceneDaylight.value, targetDaylight, ease);
      uniforms.cloudTime.value = elapsed;
      const rainTarget=mood === "heavy-rain" ? 1 : mood === "rain" ? .48 : 0;
      uniforms.rainShade.value=THREE.MathUtils.lerp(uniforms.rainShade.value,rainTarget,ease);
      const shade=uniforms.rainShade.value;
      uniforms.cloudCover.value = THREE.MathUtils.lerp(uniforms.cloudCover.value, mood === "clear" ? 0.63 : rainTarget ? .18 : .30, ease);
      const day = uniforms.sceneDaylight.value;
      const moon = uniforms.moonBrightness.value;
      scene.fog.color.copy(skyNight).lerp(skyDay, day);
      scene.fog.color.lerp(wetSky,shade*day*.65);
      scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, mood === "mist" ? .009 : rainTarget ? .0012+rainTarget*.0018 : .00048, ease);
      hemisphere.color.copy(lightNight).lerp(skyDay, day);
      hemisphere.intensity = THREE.MathUtils.lerp(0.65, 2.3, day)*(1-shade*.32);
      sunlight.color.copy(lightNight).lerp(lightDay, day);
      sunlight.color.lerp(lightWarm, Math.exp(-Math.abs(currentSun.y) * 13) * day * 0.55);
      sunlight.intensity = (Math.max(0, currentSun.y) * 4.2 * day + moon * 0.25) * (mood === "clear" ? 1 : rainTarget ? .14 : .48);
      const lightDirection = currentSun.y > 0 ? currentSun : uniforms.moonDirection.value;
      sunlight.position.copy(lightDirection).multiplyScalar(100);
      water.material.uniforms.sunDirection.value.copy(lightDirection);
      water.material.uniforms.sunColor.value.copy(sunlight.color).multiplyScalar(day * 0.9 + moon * 0.18 + 0.015);
      water.material.uniforms.waterColor.value.copy(waterNight).lerp(waterDay, day);
      water.material.uniforms.waterColor.value.lerp(wetWater,shade*day*.5);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(0.72, 0.92, day)-shade*day*.07;
      rain.update(dt,elapsed,rainTarget,day);
      document.body.classList.toggle("night-scene", day < 0.45);
    },
  };
}
