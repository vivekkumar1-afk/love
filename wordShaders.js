// GLSL for the petal surface. uBloom: 0 = bud, 1 = fully open.

export const petalVertex = /* glsl */ `
  uniform float uTime;
  uniform float uBloom;
  varying vec2 vUv;
  varying float vFacing;

  void main() {
    vUv = uv;
    vec3 p = position;
    // gentle breathing once the flower is open
    p.z += sin(uTime * 1.2 + uv.y * 6.0) * 0.015 * uBloom;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 n = normalize(normalMatrix * normal);
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`;

export const petalFragment = /* glsl */ `
  uniform float uTime;
  uniform float uBloom;
  uniform vec3 uBase;
  uniform vec3 uTip;
  varying vec2 vUv;
  varying float vFacing;

  float veins(vec2 uv) {
    float centre = abs(uv.x - 0.5);
    float lines = abs(sin((uv.x - 0.5) * 38.0 + uv.y * 4.0));
    return smoothstep(0.92, 1.0, lines) * (1.0 - centre * 1.4) * 0.35;
  }

  void main() {
    vec3 col = mix(uBase, uTip, smoothstep(0.0, 1.0, vUv.y));
    col += veins(vUv) * 0.25;
    col *= 0.55 + 0.75 * vFacing;                      // soft shading
    col += vec3(0.35, 0.05, 0.12) * pow(1.0 - vFacing, 3.0) * uBloom; // rim glow
    float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    gl_FragColor = vec4(col, 0.92 * edge);
  }
`;
