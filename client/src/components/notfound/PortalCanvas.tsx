import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

type Props = {
  reducedMotion?: boolean
}

export function PortalCanvas({ reducedMotion = false }: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const mobile = window.innerWidth < 768
    const particleCount = mobile ? 700 : 2000
    const floaterCount = mobile ? 8 : 16

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !mobile,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2))
    renderer.setSize(Math.max(1, mount.clientWidth), Math.max(1, mount.clientHeight))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    if (!mobile) {
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFShadowMap
    }
    const canvas = renderer.domElement
    canvas.style.display = 'block'
    canvas.setAttribute('aria-hidden', 'true')
    mount.appendChild(canvas)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x030306)
    scene.fog = new THREE.FogExp2(0x030306, 0.07)

    const camera = new THREE.PerspectiveCamera(
      46,
      mount.clientWidth / Math.max(1, mount.clientHeight),
      0.1,
      100,
    )
    camera.position.set(0, 0, 7.2)

    // Environment for realistic reflections
    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    const envTex = pmrem.fromScene(room, 0.04)
    pmrem.dispose()
    scene.environment = envTex.texture
    scene.environmentRotation.set(-0.6, 0.4, 0)

    // Lights
    scene.add(new THREE.AmbientLight(0xffffff, 0.22))
    const key = new THREE.DirectionalLight(0xffffff, 1.15)
    key.position.set(4, 5, 6)
    if (!mobile) {
      key.castShadow = true
      key.shadow.mapSize.set(1024, 1024)
      key.shadow.radius = 6
      key.shadow.bias = -0.0003
    }
    scene.add(key)
    const redLight = new THREE.PointLight(0xff2a2a, 1.0, 14)
    redLight.position.set(-3.2, -1.4, 2.4)
    scene.add(redLight)
    const silverLight = new THREE.PointLight(0xb8b8cc, 0.7, 14)
    silverLight.position.set(3.4, -2.2, 1.8)
    scene.add(silverLight)

    const world = new THREE.Group()
    scene.add(world)

    // --- Portal (glass torus) ---
    const portalGeo = new THREE.TorusGeometry(2.15, 0.16, mobile ? 24 : 48, mobile ? 96 : 160)
    const portalMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8e8f0,
      metalness: 0.05,
      roughness: 0.04,
      transmission: 0.92,
      thickness: 0.55,
      ior: 1.5,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.5,
      transparent: true,
      opacity: 0.9,
    })
    const portal = new THREE.Mesh(portalGeo, portalMat)
    portal.castShadow = true
    world.add(portal)

    // Inner energy core
    const coreGeo = new THREE.IcosahedronGeometry(0.95, mobile ? 1 : 2)
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x14060a,
      metalness: 0.85,
      roughness: 0.22,
      emissive: 0x3a0808,
      emissiveIntensity: 0.55,
      envMapIntensity: 1.2,
    })
    const core = new THREE.Mesh(coreGeo, coreMat)
    world.add(core)

    // Orbital rings
    const ringGroup = new THREE.Group()
    world.add(ringGroup)
    const ringMaterials = [0xffffff, 0xff3030, 0xc8c8d8]
    for (let i = 0; i < 3; i++) {
      const r = new THREE.TorusGeometry(1.35 + i * 0.22, 0.012, 12, 128)
      const rm = new THREE.MeshBasicMaterial({
        color: ringMaterials[i],
        transparent: true,
        opacity: i === 1 ? 0.75 : 0.45,
      })
      const ring = new THREE.Mesh(r, rm)
      ring.rotation.x = Math.PI / 2 + i * 0.35
      ring.rotation.z = i * 0.6
      ringGroup.add(ring)
    }

    // Floating geometric objects
    const floaterGeos = [
      new THREE.IcosahedronGeometry(0.22, 0),
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.TetrahedronGeometry(0.26, 0),
      new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.DodecahedronGeometry(0.2, 0),
    ]
    const floaterMats = [
      new THREE.MeshPhysicalMaterial({ color: 0xd8d8e4, metalness: 0.95, roughness: 0.12, envMapIntensity: 1.4 }),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.6, roughness: 0.08, transmission: 0.6, thickness: 0.4, ior: 1.45, transparent: true, opacity: 0.85, envMapIntensity: 1.3 }),
      new THREE.MeshPhysicalMaterial({ color: 0xff2a2a, metalness: 0.7, roughness: 0.18, emissive: 0x2a0000, emissiveIntensity: 0.35, envMapIntensity: 1.1 }),
    ]
    type Floater = { mesh: THREE.Mesh; radius: number; speed: number; phase: number; tilt: number; bobAmp: number; bobSpeed: number; axis: THREE.Vector3 }
    const floaters: Floater[] = []
    for (let i = 0; i < floaterCount; i++) {
      const geo = floaterGeos[i % floaterGeos.length]
      const mat = floaterMats[i % floaterMats.length].clone()
      const mesh = new THREE.Mesh(geo, mat)
      const radius = 2.9 + Math.random() * 1.6
      const phase = Math.random() * Math.PI * 2
      const tilt = (Math.random() - 0.5) * 0.8
      mesh.position.set(
        Math.cos(phase) * radius,
        (Math.random() - 0.5) * 2.4,
        Math.sin(phase) * radius * 0.6,
      )
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
      mesh.castShadow = true
      world.add(mesh)
      floaters.push({
        mesh,
        radius,
        speed: 0.08 + Math.random() * 0.18,
        phase,
        tilt,
        bobAmp: 0.15 + Math.random() * 0.25,
        bobSpeed: 0.6 + Math.random() * 0.8,
        axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
      })
    }

    // Particles (stars / dust)
    const positions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      const r = 4 + Math.random() * 6
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7
      positions[i * 3 + 2] = r * Math.cos(phi)
    }
    const pGeo = new THREE.BufferGeometry()
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const pMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: mobile ? 0.025 : 0.018,
      transparent: true,
      opacity: 0.7,
      sizeAttenuation: true,
      depthWrite: false,
    })
    const points = new THREE.Points(pGeo, pMat)
    world.add(points)

    // Energy trails (glowing lines)
    const trailsGroup = new THREE.Group()
    world.add(trailsGroup)
    const trailCount = mobile ? 3 : 6
    for (let i = 0; i < trailCount; i++) {
      const pts: THREE.Vector3[] = []
      const segs = 48
      for (let j = 0; j <= segs; j++) {
        const t = (j / segs) * Math.PI * 2
        const r = 2.6 + Math.sin(t * 3 + i) * 0.35
        pts.push(
          new THREE.Vector3(
            Math.cos(t) * r,
            Math.sin(t * 2 + i) * 0.9,
            Math.sin(t) * r * 0.5,
          ),
        )
      }
      const curve = new THREE.CatmullRomCurve3(pts, true)
      const tube = new THREE.TubeGeometry(curve, 96, 0.012, 8, true)
      const tmat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xff3030 : 0xffffff,
        transparent: true,
        opacity: i % 2 === 0 ? 0.55 : 0.35,
      })
      const mesh = new THREE.Mesh(tube, tmat)
      mesh.rotation.x = i * 0.4
      mesh.rotation.y = i * 0.7
      trailsGroup.add(mesh)
    }

    // Metallic "404" digits from rounded boxes
    const digitMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcdce6,
      metalness: 0.95,
      roughness: 0.12,
      envMapIntensity: 1.6,
      clearcoat: 0.6,
      clearcoatRoughness: 0.08,
    })
    const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const g = new RoundedBoxGeometry(w, h, d, 3, 0.04)
      const m = new THREE.Mesh(g, digitMat)
      m.position.set(x, y, z)
      m.castShadow = true
      return m
    }
    const makeDigit = (digit: string) => {
      const g = new THREE.Group()
      if (digit === '0') {
        g.add(bar(0.95, 0.16, 0.22, 0, 0.85, 0))
        g.add(bar(0.95, 0.16, 0.22, 0, -0.85, 0))
        g.add(bar(0.16, 1.7, 0.22, -0.4, 0, 0))
        g.add(bar(0.16, 1.7, 0.22, 0.4, 0, 0))
      } else if (digit === '4') {
        g.add(bar(0.16, 1.05, 0.22, -0.4, 0.48, 0))
        g.add(bar(0.95, 0.16, 0.22, 0, -0.05, 0))
        g.add(bar(0.16, 2.0, 0.22, 0.4, 0, 0))
      }
      return g
    }
    const digitsGroup = new THREE.Group()
    const d1 = makeDigit('4')
    const d2 = makeDigit('0')
    const d3 = makeDigit('4')
    d1.position.x = -1.55
    d2.position.x = 0
    d3.position.x = 1.55
    digitsGroup.add(d1, d2, d3)
    digitsGroup.position.set(0, 0.15, 1.35)
    digitsGroup.scale.setScalar(0.72)
    world.add(digitsGroup)

    // Mouse tracking
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 }
    const onPointerMove = (e: PointerEvent) => {
      const rect = mount.getBoundingClientRect()
      pointer.targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.targetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const clock = new THREE.Clock()
    let raf = 0
    let alive = true

    const animate = () => {
      if (!alive) return
      raf = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()
      const dt = Math.min(clock.getDelta(), 0.05)

      // Parallax smoothing
      pointer.x += (pointer.targetX - pointer.x) * 0.06
      pointer.y += (pointer.targetY - pointer.y) * 0.06
      if (!reducedMotion) {
        world.rotation.y = pointer.x * 0.35
        world.rotation.x = pointer.y * 0.22
      }

      // Portal rotation
      if (!reducedMotion) {
        portal.rotation.z = t * 0.12
        portal.rotation.x = Math.sin(t * 0.3) * 0.08
        core.rotation.x = t * 0.25
        core.rotation.y = t * 0.35
        ringGroup.children.forEach((r, i) => {
          r.rotation.z = t * (0.4 + i * 0.15) * (i % 2 === 0 ? 1 : -1)
        })
        trailsGroup.rotation.y = t * 0.18
        points.rotation.y = t * 0.05
        digitsGroup.position.y = 0.15 + Math.sin(t * 1.1) * 0.08
        digitsGroup.rotation.y = Math.sin(t * 0.6) * 0.06
      }

      // Floaters orbit
      floaters.forEach((f) => {
        if (!reducedMotion) {
          f.phase += f.speed * dt
          const x = Math.cos(f.phase) * f.radius
          const z = Math.sin(f.phase) * f.radius * 0.6
          const y = Math.sin(t * f.bobSpeed + f.phase) * f.bobAmp + f.tilt
          f.mesh.position.set(x, y, z)
          f.mesh.rotation.x += 0.004
          f.mesh.rotation.y += 0.006
        }
      })

      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(animate)

    const onResize = () => {
      const w = Math.max(1, mount.clientWidth)
      const h = Math.max(1, mount.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const ro = new ResizeObserver(onResize)
    ro.observe(mount)
    window.addEventListener('resize', onResize)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      // dispose
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
          obj.geometry?.dispose?.()
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material?.dispose?.()
        }
      })
      portalGeo.dispose()
      portalMat.dispose()
      envTex.dispose()
      renderer.dispose()
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas)
    }
  }, [reducedMotion])

  return <div ref={mountRef} className="absolute inset-0" aria-hidden="true" />
}