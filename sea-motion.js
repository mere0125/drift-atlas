// Illustrative waves in the camera's local ocean, independent of archive time.
// The water, instrument and annotations all sample these same components.
const waves = [
  { x: 0.15, z: 0.06, rate: -0.8, amplitude: 0.7 },
  { x: -0.09, z: 0.17, rate: 1.1, amplitude: 0.38 },
  { x: 0.28, z: 0.2, rate: -1.4, amplitude: 0.16 },
  { x: 0.56, z: 0.4, rate: -2.8, amplitude: 0.0288 },
  { x: 0.55, z: 0.32, rate: -2.2, amplitude: 0.11 },
  { x: -0.42, z: 0.74, rate: 1.8, amplitude: 0.06 },
];

export function sampleSea(x, z, time, result, strength = 1) {
  result.height = result.dx = result.dz = 0;
  for (const wave of waves) {
    const phase = wave.x * x + wave.z * z + wave.rate * time;
    const slope = wave.amplitude * Math.cos(phase);
    result.height += wave.amplitude * Math.sin(phase);
    result.dx += wave.x * slope;
    result.dz += wave.z * slope;
  }
  result.height *= strength;
  result.dx *= strength;
  result.dz *= strength;
  return result;
}

const float = (value) => Number.isInteger(value) ? `${value}.0` : String(value);
export const SEA_GLSL = `
  uniform float waveStrength;
  vec3 sampleSea(vec2 point, float seaTime) {
    vec3 result = vec3(0.0);
    ${waves.map((wave, index) => `
      float phase${index} = dot(point, vec2(${float(wave.x)}, ${float(wave.z)})) + ${float(wave.rate)} * seaTime;
      result += ${float(wave.amplitude)} * vec3(sin(phase${index}), cos(phase${index}) * ${float(wave.x)}, cos(phase${index}) * ${float(wave.z)});
    `).join("")}
    return result * waveStrength;
  }
`;
