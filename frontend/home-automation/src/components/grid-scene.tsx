import React from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";

const FLOOR_VERTEX = `
varying vec3 vWorld;
void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FLOOR_FRAGMENT = `
uniform float uTime;
varying vec3 vWorld;
float grid(vec2 p, float w) {
    vec2 g = abs(fract(p - 0.5) - 0.5) / fwidth(p);
    return 1.0 - min(min(g.x, g.y) / w, 1.0);
}
void main() {
    vec2 p = vWorld.xz;
    p.y += uTime * 1.2;
    float fine = grid(p, 1.0);
    float coarse = grid(p / 5.0, 1.6);
    float dist = length(vWorld.xz);
    float fade = exp(-dist * 0.05);
    float pulse = 0.5 + 0.5 * sin(dist * 0.6 - uTime * 2.0);
    vec3 col = vec3(0.2, 1.5, 1.9) * (fine * 0.45 + coarse * (1.0 + pulse * 0.6)) * fade;
    gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * The endless grid floor, running towards the camera
 *
 * @returns the floor
 */
function Floor() {
    const material = React.useRef<THREE.ShaderMaterial>(null);
    const uniforms = React.useMemo(() => ({ uTime: { value: 0 } }), []);

    useFrame((state) => {
        if (material.current) material.current.uniforms.uTime.value = state.clock.elapsedTime;
    });

    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
            <planeGeometry args={[200, 200]} />
            <shaderMaterial
                ref={material}
                vertexShader={FLOOR_VERTEX}
                fragmentShader={FLOOR_FRAGMENT}
                uniforms={uniforms}
                toneMapped={false}
            />
        </mesh>
    );
}

/**
 * A ringed sun low on the horizon
 *
 * @returns the sun
 */
function Horizon() {
    const ring = React.useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (ring.current) ring.current.rotation.z = state.clock.elapsedTime * 0.05;
    });

    return (
        <group position={[0, 3, -60]}>
            <mesh>
                <circleGeometry args={[9, 64]} />
                <meshBasicMaterial color={[0.08, 0.5, 0.75]} toneMapped={false} />
            </mesh>
            <mesh ref={ring}>
                <ringGeometry args={[11, 11.15, 128]} />
                <meshBasicMaterial color={[0.3, 1.5, 1.9]} toneMapped={false} />
            </mesh>
        </group>
    );
}

/**
 * The camera drifts slowly from side to side
 *
 * @returns nothing, it moves the camera
 */
function Drift() {
    useFrame((state) => {
        const t = state.clock.elapsedTime;
        state.camera.position.x = Math.sin(t * 0.12) * 1.5;
        state.camera.position.y = 1.2 + Math.sin(t * 0.17) * 0.2;
        state.camera.lookAt(0, 1, -20);
    });
    return null;
}

/**
 * The properties for {@link GridScene}
 */
export type GridSceneProps = {
    /** Render one still frame instead of animating */
    still?: boolean;
};

/**
 * A neon grid floor under a starry sky with a sun on the horizon, bloomed
 *
 * @returns the canvas
 */
export default function GridScene(props: GridSceneProps) {
    return (
        <Canvas
            camera={{ position: [0, 1.2, 6], fov: 60 }}
            dpr={1}
            frameloop={props.still ? "demand" : "always"}
            gl={{ antialias: false, powerPreference: "low-power" }}
        >
            <color attach={"background"} args={["#00040a"]} />
            <fog attach={"fog"} args={["#00040a", 20, 70]} />
            <Stars radius={80} depth={20} count={2500} factor={4} fade={true} speed={props.still ? 0 : 0.6} />
            <Horizon />
            <Floor />
            {!props.still && <Drift />}
            <EffectComposer multisampling={0}>
                <Bloom intensity={1.4} luminanceThreshold={0.1} mipmapBlur={true} radius={0.8} />
                <Vignette darkness={0.85} offset={0.2} />
            </EffectComposer>
        </Canvas>
    );
}
