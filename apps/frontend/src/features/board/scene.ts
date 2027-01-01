import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  SRGBColorSpace,
  Scene,
  SphereGeometry,
  Vector2,
  WebGLRenderer,
  type Object3D,
} from 'three'

import { ON_BOARD_LED, type Board, type BoardPart } from './boards'

const THICKNESS = 1.6
const SELECTED = new Color('#00e5ff')
const BLACK = new Color('#000000')
const LED_COLORS = ['#ff3333', '#ffb000', '#00ff41', '#00e5ff']

/** A GPIO and its level, from 0 to 255. */
export type PinLevel = [gpio: number, level: number]
/** Pixels of the printed drawing per millimeter. */
const PRINT = 24

export type BoardScene = {
  select: (id: string | null) => void
  /** Each pin gets an LED, with a color by its place in the list. */
  light: (levels: PinLevel[]) => void
  turn: (dx: number, dy: number) => void
  zoom: (factor: number) => void
  view: (name: 'top' | 'side') => void
  /** The part or pin under a point of the canvas, in CSS pixels. */
  pick: (x: number, y: number) => string | null
  resize: () => void
  dispose: () => void
}

function printedTop(board: Board): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = board.size.w * PRINT
  canvas.height = board.size.d * PRINT
  const draw = canvas.getContext('2d')!
  draw.fillStyle = board.color
  draw.fillRect(0, 0, canvas.width, canvas.height)
  const px = (x: number, y: number) => [x * PRINT, canvas.height - y * PRINT] as const

  draw.fillStyle = '#e8edf2'
  draw.textBaseline = 'middle'
  draw.font = `600 ${1.45 * PRINT}px "JetBrains Mono Variable", monospace`
  for (const pin of board.pins) {
    const [x, y] = px(pin.x, pin.y)
    const isTop = pin.y > board.size.d / 2
    draw.save()
    draw.translate(x, y + (isTop ? 1 : -1) * 2.1 * PRINT)
    draw.rotate(-Math.PI / 2)
    draw.textAlign = isTop ? 'right' : 'left'
    draw.fillText(pin.label, 0, 0)
    draw.restore()
    if (!board.headers) {
      draw.beginPath()
      draw.arc(x, y, 0.85 * PRINT, 0, Math.PI * 2)
      draw.fillStyle = '#d9a441'
      draw.fill()
      draw.beginPath()
      draw.arc(x, y, 0.45 * PRINT, 0, Math.PI * 2)
      draw.fillStyle = '#1b1300'
      draw.fill()
      draw.fillStyle = '#e8edf2'
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

export function createScene(canvas: HTMLCanvasElement, board: Board): BoardScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 1, 800)
  scene.add(new AmbientLight('#ffffff', 1.5))
  const sun = new DirectionalLight('#ffffff', 2.6)
  sun.position.set(-40, 90, 50)
  scene.add(sun)
  const rim = new DirectionalLight('#9fdcff', 0.9)
  rim.position.set(60, 40, -60)
  scene.add(rim)

  // The board lies flat, with its center at the origin
  const root = new Group()
  scene.add(root)
  const place = (object: Object3D, x: number, y: number, height: number) =>
    object.position.set(x - board.size.w / 2, height, board.size.d / 2 - y)

  const meshes = new Map<string, Mesh<BoxGeometry | CylinderGeometry, MeshStandardMaterial>>()
  const add = (
    parent: Object3D,
    geometry: BoxGeometry | CylinderGeometry | SphereGeometry,
    options: ConstructorParameters<typeof MeshStandardMaterial>[0],
  ) => {
    const mesh = new Mesh(geometry, new MeshStandardMaterial(options))
    parent.add(mesh)
    return mesh
  }

  const edge = { color: board.color, roughness: 0.7 }
  const pcb = new Mesh(new BoxGeometry(board.size.w, THICKNESS, board.size.d), [
    new MeshStandardMaterial(edge),
    new MeshStandardMaterial(edge),
    new MeshStandardMaterial({ map: printedTop(board), roughness: 0.55 }),
    new MeshStandardMaterial(edge),
    new MeshStandardMaterial(edge),
    new MeshStandardMaterial(edge),
  ])
  pcb.position.y = -THICKNESS / 2
  root.add(pcb)

  function addPart(part: BoardPart) {
    const { box, look } = part
    const metal = look === 'metal'
    const body = add(root, new BoxGeometry(box.w, box.h, box.d), {
      color: part.color,
      metalness: metal ? 0.75 : 0.05,
      roughness: metal ? 0.38 : 0.6,
    })
    place(body, box.x, box.y, box.h / 2 + (look === 'dip' ? 1 : 0))
    body.name = part.id
    meshes.set(part.id, body as Mesh<BoxGeometry, MeshStandardMaterial>)

    if (look === 'dip' || look === 'chip') {
      // Legs on both long sides, and the dot that marks pin 1
      const count = look === 'dip' ? 14 : 6
      const step = (look === 'dip' ? 2.54 : (box.w * 0.8) / (count - 1))
      for (let i = 0; i < count; i += 1) {
        for (const side of [-1, 1]) {
          const leg = add(root, new BoxGeometry(look === 'dip' ? 0.9 : 0.35, look === 'dip' ? 3 : 0.3, 0.7), {
            color: '#cfd5db', metalness: 0.8, roughness: 0.35,
          })
          place(leg, box.x + (i - (count - 1) / 2) * step, box.y + side * (box.d / 2 + 0.3), look === 'dip' ? 1.4 : 0.2)
        }
      }
      const dot = add(body, new CylinderGeometry(box.d * 0.07, box.d * 0.07, 0.05, 20), { color: '#5b636c' })
      dot.position.set(-box.w * 0.42, box.h / 2, box.d * 0.32)
    }
    if (look === 'button') {
      const cap = add(body, new CylinderGeometry(box.w * 0.28, box.w * 0.28, 0.9, 24), { color: '#30363d' })
      cap.position.y = box.h / 2 + 0.3
    }
  }
  board.parts.forEach(addPart)

  board.pins.forEach((pin, index) => {
    const height = board.headers ? 8.5 : 0.25
    const socket = add(root, new BoxGeometry(2.5, height, 2.5), {
      color: board.headers ? '#1f2226' : '#d9a441',
      roughness: 0.6,
      metalness: board.headers ? 0 : 0.6,
      transparent: !board.headers,
      opacity: board.headers ? 1 : 0.02,
    })
    place(socket, pin.x, pin.y, height / 2)
    socket.name = `pin:${index}`
    meshes.set(socket.name, socket as Mesh<BoxGeometry, MeshStandardMaterial>)
    if (board.headers) {
      const hole = add(socket, new BoxGeometry(1, 0.06, 1), { color: '#050607' })
      hole.position.y = height / 2
    }
  })

  // --- LEDs
  const bulbs = new Map<number, { glass: MeshStandardMaterial; glow: PointLight; color: Color }>()

  function bulbFor(gpio: number) {
    const saved = bulbs.get(gpio)
    if (saved) return saved
    const pin = board.pins.find((item) => item.gpio === gpio)
    if (!pin) return null
    const group = new Group()
    place(group, pin.x, pin.y, board.headers ? 8.5 : 0.3)
    root.add(group)
    const color = new Color(LED_COLORS[bulbs.size % LED_COLORS.length])
    const wire = add(group, new CylinderGeometry(0.25, 0.25, 6, 8), { color: '#cfd5db', metalness: 0.8, roughness: 0.3 })
    wire.position.y = 3
    const glass = new MeshStandardMaterial({ transparent: true, opacity: 0.88 })
    const body = new Mesh(new CylinderGeometry(2, 2, 3.4, 24), glass)
    body.position.y = 7
    const dome = new Mesh(new SphereGeometry(2, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass)
    dome.position.y = 8.7
    group.add(body, dome)
    const glow = new PointLight(color, 0, 60, 1.4)
    glow.position.y = 10
    group.add(glow)
    const bulb = { glass, glow, color }
    bulbs.set(gpio, bulb)
    return bulb
  }

  // --- camera
  const reach = Math.max(board.size.w, board.size.d * 1.4)
  let angle = -0.45
  let height = 0.95
  let distance = reach * 1.85
  let frame = 0

  function render() {
    frame = 0
    const fit = distance * Math.max(1, 1.25 / camera.aspect)
    camera.position.set(
      Math.sin(angle) * Math.cos(height) * fit,
      Math.sin(height) * fit,
      Math.cos(angle) * Math.cos(height) * fit,
    )
    camera.lookAt(0, 1, 0)
    renderer.render(scene, camera)
  }
  /** Draws only when something changed, to save battery. */
  const update = () => {
    if (frame === 0) frame = requestAnimationFrame(render)
  }

  function resize() {
    const { clientWidth, clientHeight } = canvas
    if (clientWidth === 0) return
    renderer.setSize(clientWidth, clientHeight, false)
    camera.aspect = clientWidth / clientHeight
    camera.updateProjectionMatrix()
    update()
  }

  let selected: string | null = null
  const paint = (id: string | null, on: boolean) => {
    const mesh = id === null ? undefined : meshes.get(id)
    if (!mesh) return
    mesh.material.emissive.copy(on ? SELECTED : BLACK)
    mesh.material.emissiveIntensity = on ? 0.55 : 0
    if (!board.headers && mesh.name.startsWith('pin:')) mesh.material.opacity = on ? 1 : 0.02
  }

  resize()
  return {
    select(id) {
      paint(selected, false)
      selected = id
      paint(selected, true)
      update()
    },
    light(levels) {
      for (const [gpio, level] of levels) {
        const strength = level / 255
        const own = ON_BOARD_LED[board.id] === gpio ? meshes.get('led') : undefined
        if (own) {
          own.material.emissive.copy(own.material.color)
          own.material.emissiveIntensity = strength * 3
        }
        const bulb = bulbFor(gpio)
        if (!bulb) continue
        bulb.glass.color.copy(bulb.color).multiplyScalar(0.18 + strength * 0.82)
        bulb.glass.emissive.copy(bulb.color)
        bulb.glass.emissiveIntensity = strength * 2.2
        bulb.glow.intensity = strength * 260
      }
      update()
    },
    turn(dx, dy) {
      angle -= dx
      height = Math.max(0.15, Math.min(1.5, height + dy))
      update()
    },
    zoom(factor) {
      distance = Math.max(reach * 0.9, Math.min(reach * 3, distance * factor))
      update()
    },
    view(name) {
      angle = name === 'top' ? 0 : -0.45
      height = name === 'top' ? 1.5 : 0.75
      distance = reach * 1.85
      update()
    },
    pick(x, y) {
      const point = new Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2)
      const ray = new Raycaster()
      ray.setFromCamera(point, camera)
      return ray.intersectObjects([...meshes.values(), pcb], false)[0]?.object.name || null
    },
    resize,
    dispose() {
      cancelAnimationFrame(frame)
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return
        object.geometry.dispose()
        for (const material of [object.material].flat() as MeshStandardMaterial[]) {
          material.map?.dispose()
          material.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
