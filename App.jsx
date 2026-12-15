import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import Flower from "./Flower.jsx";
import languages from "./LanguageData.json";

const TOTAL_SENTENCES = 22186;
const DURATION = 24; // seconds for the whole bud -> quote timeline
const STAGES = [
  ["bud", 0],
  ["stem", 0.12],
  ["bloom", 0.42],
  ["quote", 0.8],
];

const clamp01 = (x) => Math.min(1, Math.max(0, x));

export default function App() {
  const progressRef = useRef(0);
  const [p, setP] = useState(0);

  useEffect(() => {
    let raf, start = performance.now();
    const loop = (now) => {
      const t = clamp01((now - start) / 1000 / DURATION);
      progressRef.current = t;
      setP(t);
      if (t < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const replay = () => window.location.reload();
  const count = clamp01((p - 0.4) / 0.4);
  const sentences = Math.round(TOTAL_SENTENCES * count);
  const langs = Math.round(languages.length * count);
  const stageIdx = STAGES.reduce((acc, [, at], i) => (p >= at ? i : acc), 0);
  const secs = Math.floor(p * DURATION);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "#000", color: "#fff", fontFamily: "ui-monospace, Menlo, monospace" }}>
      <Canvas camera={{ position: [0, 0.2, 5.2], fov: 45 }} dpr={[1, 2]}>
        <color attach="background" args={["#000"]} />
        <ambientLight intensity={0.6} />
        <pointLight position={[3, 4, 4]} intensity={30} color="#ff9aa8" />
        <Flower progressRef={progressRef} words={languages} />
        <OrbitControls enablePan={false} minDistance={3} maxDistance={9} />
        <EffectComposer>
          <Bloom intensity={0.9} luminanceThreshold={0.25} mipmapBlur />
        </EffectComposer>
      </Canvas>

      {/* counters */}
      <div style={{ position: "absolute", top: 20, left: 24, pointerEvents: "none" }}>
        <div style={{ fontSize: 12, opacity: 0.6 }}>sentences</div>
        <div style={{ fontSize: 40, fontWeight: 700 }}>
          {sentences.toLocaleString()} <span style={{ fontSize: 16, opacity: 0.5, fontWeight: 400 }}>/ {TOTAL_SENTENCES.toLocaleString()}</span>
        </div>
        <div style={{ fontSize: 12, opacity: 0.6, marginTop: 14 }}>languages</div>
        <div style={{ fontSize: 40, fontWeight: 700 }}>
          {langs} <span style={{ fontSize: 16, opacity: 0.5, fontWeight: 400 }}>/ {languages.length}</span>
        </div>
      </div>

      {/* closing quote */}
      <div
        style={{
          position: "absolute", left: 0, right: 0, bottom: 90, textAlign: "center",
          fontFamily: "Georgia, serif", fontSize: 24, padding: "0 24px", pointerEvents: "none",
          opacity: clamp01((p - 0.82) / 0.1), transition: "opacity .3s",
        }}
      >
        Love has no language,<br />yet every language knows how to express it.
      </div>

      {/* stage bar */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", gap: 18, alignItems: "center", padding: "10px 18px", fontSize: 12, background: "rgba(10,10,14,.85)", borderTop: "1px solid #222" }}>
        {STAGES.map(([name], i) => (
          <span key={name} style={{ opacity: i <= stageIdx ? 1 : 0.35 }}>
            <span style={{ color: i <= stageIdx ? "#ff5d73" : "#555" }}>●</span> {name}
          </span>
        ))}
        <span style={{ marginLeft: "auto", cursor: "pointer", opacity: 0.7 }} onClick={replay}>
          ↻ replay · 00:{String(secs).padStart(2, "0")}
        </span>
      </div>
    </div>
  );
}
