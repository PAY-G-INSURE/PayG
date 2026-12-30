import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment } from '@react-three/drei'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader'
import * as THREE from 'three'

let geometryPromise

function getLogoGeometry() {
  if (!geometryPromise) {
    geometryPromise = new Promise((resolve, reject) => {
      new SVGLoader().load('/logo-white.svg', data => {
        const shapes = data.paths.flatMap(path => SVGLoader.createShapes(path))
        if (!shapes.length) {
          reject(new Error('PayG logo SVG contains no drawable shapes'))
          return
        }
        const geometry = new THREE.ExtrudeGeometry(shapes, {
          depth: 20,
          bevelEnabled: true,
          bevelThickness: 4,
          bevelSize: 2.5,
          bevelSegments: 6,
        })
        geometry.center()
        resolve(geometry)
      }, undefined, reject)
    })
  }
  return geometryPromise
}

// Warm the SVG request as soon as this lazily loaded module is evaluated.
// The intro animation can now overlap the network and geometry work.
void getLogoGeometry().catch(() => {})

function AnimatedLogo({ scale, onReady, tilt = true }) {
  const groupRef = useRef()
  const [geometry, setGeometry] = useState(null)

  useEffect(() => {
    let mounted = true
    getLogoGeometry()
      .then(nextGeometry => {
        if (!mounted) return
        setGeometry(nextGeometry)
        onReady?.()
      })
      .catch(() => onReady?.())
    return () => { mounted = false }
  }, [onReady])

  useFrame(({ pointer }) => {
    if (!groupRef.current) return
    groupRef.current.rotation.y += 0.008
    const targetX = tilt ? pointer.y * 0.12 : 0
    const targetZ = tilt ? -pointer.x * 0.08 : 0
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.035
    groupRef.current.rotation.z += (targetZ - groupRef.current.rotation.z) * 0.035
  })

  if (!geometry) return null

  return (
    <group ref={groupRef} scale={scale}>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color="#C0C8D8"
          metalness={0.95}
          roughness={0.05}
          emissive="#4466AA"
          emissiveIntensity={0.08}
        />
      </mesh>
    </group>
  )
}

export default function LogoScene({ scale = [0.006, -0.006, 0.006], onReady, environment = true, tilt = true }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 4.5], fov: 42 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <ambientLight intensity={1.1} />
      <pointLight position={[5, 5, 5]} intensity={3.2} color="#ffffff" />
      <pointLight position={[-5, -4, -2]} intensity={1.5} color="#9ea9bf" />
      <spotLight position={[0, 8, 5]} angle={.3} penumbra={1} intensity={4} color="#ffffff" />
      <Suspense fallback={null}>
        <AnimatedLogo scale={scale} onReady={onReady} tilt={tilt} />
        {environment && <Environment preset="studio" />}
      </Suspense>
    </Canvas>
  )
}
