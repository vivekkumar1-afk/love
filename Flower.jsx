import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import {
  LAYERS,
  PETALS_PER_LAYER,
  layerConfig,
  petalPoint,
  buildWordPlacements,
} from "./petalCoordinates.js";
import { petalVertex, petalFragment } from "./wordShaders.js";

const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (p, a, b) => ease(clamp01((p - a) / (b - a)));

function makePetalGeometry() {
  const nu = 24, nv = 10;
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      const u = i / nu;
      const v = (j / nv) * 2 - 1;
      pos.push(...petalPoint(u, v));
      uvs.push((v + 1) / 2, u);
    }
  }
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function Flower({ progressRef, words }) {
  const geometry = useMemo(makePetalGeometry, []);
  const placements = useMemo(() => buildWordPlacements(words), [words]);
  const petalGroups = useRef([]);
  const materials = useRef([]);
  const headRef = useRef();
  const stemRef = useRef();
  const wordRefs = useRef([]);

  // one material per layer so colours differ slightly
  const layerMaterials = useMemo(
    () =>
      Array.from({ length: LAYERS }, (_, l) =>
        new THREE.ShaderMaterial({
          vertexShader: petalVertex,
          fragmentShader: petalFragment,
          transparent: true,
          side: THREE.DoubleSide,
          uniforms: {
            uTime: { value: 0 },
            uBloom: { value: 0 },
            uBase: { value: new THREE.Color().setHSL(0.98, 0.8, 0.12 + l * 0.04) },
            uTip: { value: new THREE.Color().setHSL(0.97 - l * 0.01, 0.75, 0.38 + l * 0.08) },
          },
        })
      ),
    []
  );
  materials.current = layerMaterials;

  useFrame((state) => {
    const p = progressRef.current;
    const stemGrow = seg(p, 0.12, 0.42);
    const bloom = seg(p, 0.42, 0.8);
    const t = state.clock.elapsedTime;

    if (stemRef.current) {
      stemRef.current.scale.y = Math.max(0.001, stemGrow);
      stemRef.current.position.y = -2.2 + stemGrow * 1.1;
    }
    if (headRef.current) {
      headRef.current.position.y = -2.2 + stemGrow * 2.2;
      headRef.current.rotation.y = t * 0.12;
      const s = 0.55 + seg(p, 0, 0.12) * 0.15 + bloom * 0.55;
      headRef.current.scale.setScalar(s);
    }
    layerMaterials.forEach((m) => {
      m.uniforms.uTime.value = t;
      m.uniforms.uBloom.value = bloom;
    });
    petalGroups.current.forEach((g) => {
      if (!g) return;
      const { closedAngle, openAngle } = g.userData.cfg;
      g.rotation.x = THREE.MathUtils.lerp(closedAngle, openAngle, bloom);
    });
    wordRefs.current.forEach((w, i) => {
      if (!w) return;
      const show = seg(p, 0.5 + (i / placements.length) * 0.25, 0.58 + (i / placements.length) * 0.25);
      w.fillOpacity = show;
    });
  });

  return (
    <group>
      {/* stem */}
      <mesh ref={stemRef} position={[0, -2.2, 0]}>
        <cylinderGeometry args={[0.03, 0.05, 2.2, 12]} />
        <meshStandardMaterial color="#1f6b3a" emissive="#0b2a15" />
      </mesh>

      {/* flower head: layers of petals around Y */}
      <group ref={headRef} position={[0, -2.2, 0]}>
        {Array.from({ length: LAYERS }).flatMap((_, layer) => {
          const cfg = layerConfig(layer);
          return Array.from({ length: PETALS_PER_LAYER }).map((__, k) => {
            const yaw = cfg.yaw + (k / PETALS_PER_LAYER) * Math.PI * 2;
            const key = `${layer}-${k}`;
            return (
              <group key={key} rotation={[0, yaw, 0]} position={[0, cfg.lift, 0]} scale={cfg.scale}>
                <group
                  ref={(el) => {
                    if (el) el.userData.cfg = cfg;
                    petalGroups.current[layer * PETALS_PER_LAYER + k] = el;
                  }}
                >
                  <mesh geometry={geometry} material={layerMaterials[layer]} />
                  {placements
                    .map((w, i) => ({ w, i }))
                    .filter(({ w }) => w.layer === layer && w.petal === k)
                    .map(({ w, i }) => (
                      <Text
                        key={w.lang}
                        ref={(el) => (wordRefs.current[i] = el)}
                        position={[w.pos[0], w.pos[1], w.pos[2] + 0.01]}
                        rotation={[w.tilt, 0, 0]}
                        fontSize={0.075}
                        color="#9fe3b0"
                        anchorX="center"
                        anchorY="middle"
                        maxWidth={0.5}
                        textAlign="center"
                        fillOpacity={0}
                      >
                        {w.text}
                      </Text>
                    ))}
                </group>
              </group>
            );
          });
        })}
      </group>
    </group>
  );
}
