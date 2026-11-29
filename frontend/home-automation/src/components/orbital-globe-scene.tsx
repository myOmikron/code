import React from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls, Stars } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import clsx from "clsx";
import { Room } from "src/api/generated";
import { SNOISE } from "src/utils/glsl-noise";

const NEON = new THREE.Color(0.24, 0.91, 1);

const DOT_VERTEX = `
uniform float uTime;
attribute float aSeed;
varying float vLand;
varying float vRim;
${SNOISE}
void main() {
    float land = snoise(position * 1.3) + 0.5 * snoise(position * 3.1);
    vLand = smoothstep(0.05, 0.35, land);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vec3 n = normalize(normalMatrix * position);
    vRim = pow(1.0 - abs(dot(n, normalize(-mv.xyz))), 2.0);
    float twinkle = 0.75 + 0.25 * sin(uTime * 2.0 + aSeed * 40.0);
    gl_PointSize = (1.2 + vLand * 2.2) * twinkle * (6.0 / -mv.z);
    gl_Position = projectionMatrix * mv;
}
`;

const DOT_FRAGMENT = `
uniform vec3 uColor;
varying float vLand;
varying float vRim;
void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    vec3 col = uColor * mix(0.25, 2.6, vLand) + vec3(0.6, 1.2, 1.4) * vRim;
    gl_FragColor = vec4(col, mix(0.25, 1.0, vLand));
}
`;

const ATMOSPHERE_VERTEX = `
varying vec3 vNormal;
varying vec3 vView;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mv;
}
`;

const ATMOSPHERE_FRAGMENT = `
varying vec3 vNormal;
varying vec3 vView;
void main() {
    float d = dot(normalize(vNormal), normalize(vView));
    float f = pow(smoothstep(0.0, -0.6, d), 2.5);
    gl_FragColor = vec4(vec3(0.15, 0.9, 1.3) * f, f);
}
`;

const ARC_VERTEX = `
attribute float aT;
varying float vT;
void main() {
    vT = aT;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const ARC_FRAGMENT = `
uniform float uHead;
varying float vT;
void main() {
    float d = uHead - vT;
    float a = d > 0.0 ? exp(-d * 6.0) : 0.0;
    gl_FragColor = vec4(vec3(1.5, 3.5, 4.0) * a, a);
}
`;

/**
 * Points spread evenly over a sphere by the golden angle, each with a random seed
 *
 * @param count how many points
 * @returns the geometry
 */
function fibonacciSphere(count: number): THREE.BufferGeometry {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const angle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const radius = Math.sqrt(1 - y * y);
        positions.set([Math.cos(angle * i) * radius, y, Math.sin(angle * i) * radius], i * 3);
        seeds[i] = Math.random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    return geometry;
}

/**
 * A data arc between two random points of the globe, a light runs along it and starts over
 *
 * @returns the arc
 */
function Arc() {
    const [line, offset] = React.useMemo(() => {
        const a = new THREE.Vector3().randomDirection();
        const b = new THREE.Vector3().randomDirection();
        const mid = a
            .clone()
            .add(b)
            .normalize()
            .multiplyScalar(1 + a.distanceTo(b) * 0.45);
        const points = new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(80);
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        geometry.setAttribute("aT", new THREE.BufferAttribute(new Float32Array(points.map((_, i) => i / 80)), 1));
        const material = new THREE.ShaderMaterial({
            vertexShader: ARC_VERTEX,
            fragmentShader: ARC_FRAGMENT,
            uniforms: { uHead: { value: 0 } },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
        });
        return [new THREE.Line(geometry, material), Math.random() * 3] as const;
    }, []);

    useFrame((state) => {
        (line.material as THREE.ShaderMaterial).uniforms.uHead.value = ((state.clock.elapsedTime + offset) % 3) / 1.6;
    });

    return <primitive object={line} />;
}

/**
 * The dotted globe with its atmosphere, a scan ring and the data arcs
 *
 * @returns the globe
 */
function Globe() {
    const spin = React.useRef<THREE.Group>(null);
    const dots = React.useRef<THREE.ShaderMaterial>(null);
    const scan = React.useRef<THREE.Mesh>(null);
    const geometry = React.useMemo(() => fibonacciSphere(9000), []);
    const uniforms = React.useMemo(() => ({ uTime: { value: 0 }, uColor: { value: NEON } }), []);
    const arcs = React.useMemo(() => Array.from({ length: 14 }, (_, i) => i), []);

    useFrame((state, delta) => {
        const t = state.clock.elapsedTime;
        if (spin.current) spin.current.rotation.y += delta * 0.08;
        if (dots.current) dots.current.uniforms.uTime.value = t;
        if (scan.current) {
            const y = Math.sin(t * 0.7);
            scan.current.position.y = y;
            scan.current.scale.setScalar(Math.sqrt(1 - y * y) * 1.01 + 0.001);
        }
    });

    return (
        <group>
            <group ref={spin} rotation={[0.35, 0, 0.1]}>
                <points geometry={geometry}>
                    <shaderMaterial
                        ref={dots}
                        vertexShader={DOT_VERTEX}
                        fragmentShader={DOT_FRAGMENT}
                        uniforms={uniforms}
                        transparent={true}
                        depthWrite={false}
                        blending={THREE.AdditiveBlending}
                        toneMapped={false}
                    />
                </points>
                {arcs.map((i) => (
                    <Arc key={i} />
                ))}
                <mesh>
                    <sphereGeometry args={[0.985, 48, 48]} />
                    <meshBasicMaterial color={"#000"} />
                </mesh>
            </group>
            <mesh scale={1.25}>
                <sphereGeometry args={[1, 64, 64]} />
                <shaderMaterial
                    vertexShader={ATMOSPHERE_VERTEX}
                    fragmentShader={ATMOSPHERE_FRAGMENT}
                    side={THREE.BackSide}
                    transparent={true}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    toneMapped={false}
                />
            </mesh>
            <mesh ref={scan} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1, 0.003, 6, 160]} />
                <meshBasicMaterial color={[1, 3, 3.5]} toneMapped={false} transparent={true} opacity={0.7} />
            </mesh>
        </group>
    );
}

/**
 * The properties for {@link Satellite}
 */
type SatelliteProps = {
    /** The room's name, its label */
    name: string;
    /** Its place among the satellites, for its orbit */
    index: number;
    /** How many satellites there are */
    count: number;
    /** Whether its room is selected */
    selected: boolean;
    /** Select its room */
    onSelect: () => void;
};

/**
 * A room on its own orbit around the globe: a glowing node with the room's name
 *
 * @returns the satellite
 */
function Satellite(props: SatelliteProps) {
    const pivot = React.useRef<THREE.Group>(null);
    const node = React.useRef<THREE.Mesh>(null);
    const tilt = (props.index / props.count) * Math.PI - Math.PI / 2;
    const radius = 1.55 + (props.index % 3) * 0.18;
    const speed = 0.18 + (props.index % 4) * 0.05;

    useFrame((state, delta) => {
        if (pivot.current) pivot.current.rotation.y += delta * speed;
        if (node.current) {
            node.current.rotation.x += delta * 1.2;
            node.current.rotation.y += delta * 0.8;
            node.current.scale.setScalar(props.selected ? 1.6 + Math.sin(state.clock.elapsedTime * 6) * 0.2 : 1);
        }
    });

    return (
        <group rotation={[tilt * 0.5, 0, tilt * 0.3]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[radius, 0.002, 4, 200]} />
                <meshBasicMaterial color={[0.2, 0.8, 1]} transparent={true} opacity={0.25} toneMapped={false} />
            </mesh>
            <group ref={pivot} rotation={[0, props.index * 1.7, 0]}>
                <group position={[radius, 0, 0]}>
                    <mesh ref={node} onClick={props.onSelect}>
                        <octahedronGeometry args={[0.05]} />
                        <meshBasicMaterial color={props.selected ? [4, 3, 1] : [0.8, 3, 3.6]} toneMapped={false} />
                    </mesh>
                    <Html center={true} distanceFactor={3.5} position={[0, 0.14, 0]} zIndexRange={[20, 0]}>
                        <button
                            tabIndex={-1}
                            aria-hidden={"true"}
                            onClick={props.onSelect}
                            className={clsx(
                                "border px-1.5 py-0.5 text-[0.6rem] tracking-[0.2em] whitespace-nowrap uppercase",
                                props.selected
                                    ? "border-atl-warm text-atl-warm bg-black/70"
                                    : "border-atl-cyan/50 text-atl-cyan bg-black/50",
                            )}
                        >
                            {props.name}
                        </button>
                    </Html>
                </group>
            </group>
        </group>
    );
}

/**
 * The properties for {@link OrbitalGlobeScene}
 */
export type OrbitalGlobeSceneProps = {
    /** The rooms with their names, one satellite each */
    rooms: { room: Room; name: string }[];
    /** The selected room */
    selected?: Room;
    /** Select a room, or clear the selection with `undefined` */
    onSelect: (room?: Room) => void;
    /** Render one still frame instead of animating */
    still?: boolean;
};

/**
 * A holographic dot globe under data arcs, the rooms orbiting it as satellites, bloomed
 *
 * @returns the canvas
 */
export default function OrbitalGlobeScene(props: OrbitalGlobeSceneProps) {
    return (
        <Canvas
            camera={{ position: [0, 0.6, 4.6], fov: 45 }}
            dpr={[1, 2]}
            frameloop={props.still ? "demand" : "always"}
        >
            <color attach={"background"} args={["#000306"]} />
            <Stars radius={60} depth={30} count={2000} factor={3} fade={true} speed={props.still ? 0 : 0.6} />
            <Globe />
            {props.rooms.map((r, i) => (
                <Satellite
                    key={r.room}
                    name={r.name}
                    index={i}
                    count={props.rooms.length}
                    selected={r.room === props.selected}
                    onSelect={() => props.onSelect(r.room === props.selected ? undefined : r.room)}
                />
            ))}
            <OrbitControls enablePan={false} enableZoom={false} rotateSpeed={0.5} />
            <EffectComposer multisampling={0}>
                <Bloom intensity={1.3} luminanceThreshold={0.2} mipmapBlur={true} radius={0.75} />
                <Vignette darkness={0.8} offset={0.2} />
            </EffectComposer>
        </Canvas>
    );
}
