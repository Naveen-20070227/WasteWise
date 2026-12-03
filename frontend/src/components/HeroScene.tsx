import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float } from '@react-three/drei'
import * as THREE from 'three'
import { HeroFallback } from './HeroFallback'
import { useReducedMotion } from '../hooks/useReducedMotion'

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    )
  } catch {
    return false
  }
}

interface ErrorBoundaryState {
  hasError: boolean
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <HeroFallback />
    }
    return this.props.children
  }
}

function RenewalCore({ reducedMotion }: { reducedMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null)
  const ringARef = useRef<THREE.Mesh>(null)
  const ringBRef = useRef<THREE.Mesh>(null)
  const particlesRef = useRef<THREE.Points>(null)

  const particlePositions = useMemo(() => {
    const count = 48
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const radius = 1.65 + (i % 5) * 0.22
      const y = ((i % 7) - 3) * 0.28
      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = Math.sin(angle) * radius
    }
    return positions
  }, [])

  useFrame((state, delta) => {
    if (reducedMotion) return
    const clampedDelta = Math.min(delta, 0.05)

    if (groupRef.current) {
      const targetX = state.pointer.y * 0.18
      const targetY = state.pointer.x * 0.28
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, 0.05)
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.clock.elapsedTime * 0.14 + targetY,
        0.05,
      )
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += clampedDelta * 0.22
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z -= clampedDelta * 0.16
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= clampedDelta * 0.09
    }
  })

  return (
    <>
      <ambientLight intensity={0.75} color="#c8e6d5" />
      <directionalLight position={[4, 5, 4]} intensity={1.35} color="#d9f99d" />
      <pointLight position={[-3, -2, 3]} intensity={0.65} color="#34d399" />

      <Float
        speed={reducedMotion ? 0 : 1.4}
        rotationIntensity={reducedMotion ? 0 : 0.15}
        floatIntensity={reducedMotion ? 0 : 0.35}
      >
        <group ref={groupRef}>
          {/* Inner matte forest-green core */}
          <mesh>
            <icosahedronGeometry args={[0.92, 1]} />
            <meshStandardMaterial
              color="#1b4332"
              roughness={0.45}
              metalness={0.25}
              flatShading
            />
          </mesh>

          {/* Subtle lime-tinted geodesic wireframe */}
          <mesh scale={1.03}>
            <icosahedronGeometry args={[0.92, 1]} />
            <meshBasicMaterial color="#a3e635" wireframe transparent opacity={0.32} />
          </mesh>

          {/* Primary orbital recycling ring */}
          <mesh ref={ringARef} rotation={[Math.PI / 2.6, 0.25, 0]}>
            <torusGeometry args={[1.42, 0.022, 12, 72]} />
            <meshStandardMaterial
              color="#84cc16"
              roughness={0.35}
              metalness={0.4}
              transparent
              opacity={0.72}
            />
          </mesh>

          {/* Secondary counter-tilted ring */}
          <mesh ref={ringBRef} rotation={[-Math.PI / 3.2, -0.35, 0.4]}>
            <torusGeometry args={[1.66, 0.015, 10, 72]} />
            <meshStandardMaterial
              color="#398f6b"
              roughness={0.4}
              metalness={0.3}
              transparent
              opacity={0.55}
            />
          </mesh>
        </group>
      </Float>

      {/* Renewal particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particlePositions.length / 3}
            array={particlePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#bef264"
          size={0.045}
          sizeAttenuation
          transparent
          opacity={0.65}
        />
      </points>
    </>
  )
}

export default function HeroScene() {
  const reducedMotion = useReducedMotion()
  const [canRender3D, setCanRender3D] = useState(false)

  useEffect(() => {
    const webglOk = detectWebGLSupport()
    const isSmallLowPower =
      typeof window !== 'undefined' &&
      window.innerWidth < 640 &&
      typeof navigator !== 'undefined' &&
      (navigator.hardwareConcurrency ?? 4) <= 2

    setCanRender3D(webglOk && !isSmallLowPower)
  }, [])

  if (!canRender3D) {
    return <HeroFallback />
  }

  return (
    <SceneErrorBoundary>
      <div
        className="relative h-full w-full overflow-hidden rounded-2xl border border-emerald-900/40 bg-gradient-to-br from-[#0d1813]/90 via-[#0b120f]/90 to-[#12241c]/90"
        aria-label="Interactive 3D environmental renewal visualization"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(163,230,53,0.10),transparent_62%)]" />
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 4.6], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
        >
          <RenewalCore reducedMotion={reducedMotion} />
        </Canvas>
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-emerald-200/60">
          <span>MobileNetV3-Large Inference</span>
          <span className="font-mono text-lime-300/80">9 Waste Classes</span>
        </div>
      </div>
    </SceneErrorBoundary>
  )
}
