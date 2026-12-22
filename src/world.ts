import { lens } from './lens'
import * as T from 'three'
import {
  group,
  box,
  shape,
  batch,
  person,
  gold,
  red,
  cream,
  metal,
  ball,
  cyl,
  ring,
  soft,
} from './art'
import { build } from './set'
import { shuffle, clamp, parade, type World, type Point } from './game'
import type { Subject } from './local'
export type State = {
  phase: string
  age: number
  shot?: Shot
  labels: string[]
  misses?: number
  reduced: boolean
}
export type Shot = { people: Subject[]; answer: string; image: string }
export function makeWorld(canvas: HTMLCanvasElement, w: World) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const optics = lens(renderer)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
  const close = new T.PerspectiveCamera(37, 1, 0.08, 55)
  const stage = group(new T.Group()),
    cast = group(new T.Group())
  scene.background = new T.Color(0x15233e)
  scene.fog = new T.FogExp2(0x1f355b, 0.043)
  const hemi = new T.HemisphereLight(0xc2dfff, 0xa48ac9, 0.93),
    key = new T.DirectionalLight(0xffca8d, 2.44),
    rim = new T.DirectionalLight(0x7eafff, 3.64)
  key.position.set(-7, 7, 5)
  rim.position.set(4, 3, -8)
  const streetLamp = new T.PointLight(0xffab56, 0, 5)
  const edgeLight = new T.PointLight(0x83d4ff, 0, 4)
  scene.add(hemi, key, rim, streetLamp, edgeLight)
  const set = build(scene, stage, cast, w),
    { ravi, rider, phone, bag, band } = set
  const aroma = Array.from({ length: 6 }, () =>
    shape(cast, 2, cream, 0, -10, 0, 0.046, 0.126, 0.052, 2),
  )
  const burst = Array.from({ length: 36 }, (_, i) =>
    box(
      cast,
      [gold, red, cream, 0x45e7ce][i % 4],
      0,
      -10,
      0,
      0.089,
      0.173,
      0.04,
    ),
  )
  const students = w.people.map((_, i) => person(cast, i))
  // One opportunist has brought his own steel thali to the pickup lane.
  const tray = group(cast)
  cyl(tray, metal, 0, 0, 0, 0.492, 0.042)
  ring(tray, cream, 0, 0.024, 0, 0.523, 0.523, 0.222).rotation.x = 1.571
  const spoon = group(tray, -0.05, 0.046, 0.042)
  spoon.rotation.z = 0.99
  cyl(spoon, 0x798990, 0, 0, 0, 0.038, 0.31)
  ball(spoon, cream, 0, 0.169, 0, 0.118, 0.164, 0.053)
  const pagdi = group(cast)
  soft(pagdi, 0xf13157, 0, 0.266, 0, 0.826, 0.266, 0.768)
  ball(pagdi, gold, 0, 0.34, 0.265, 0.183, 0.21, 0.171)
  ball(pagdi, cream, 0.064, 0.51, 0.212, 0.123, 0.412, 0.063).rotation.z = -0.31
  const circles = w.people.map(() =>
    shape(cast, 4, 0xffcf33, 0, 0, 0, 1.45, 1.45, 0.42, 1),
  )
  const fixed = batch(scene, stage),
    live = batch(scene, cast)
  const extras = group(new T.Group())
  let crowd: ReturnType<typeof batch> | undefined
  function fill() {
    if (!extras.children.length)
      for (let i = 0; i < 35; i++) {
        const actor = person(extras, 11 + i)
        const row = (i % 12) >> 1,
          s = i % 2 ? 1 : -1
        actor.root.position.set(
          s * (w.X + 1.21 + Math.floor(i / 12) * 1.12 + 0.15 * Math.sin(i)),
          0,
          row * 2.01 - 5 + 0.155 * Math.cos(i),
        )
        actor.root.rotation.y = -s * (0.16 + 0.1 * Math.cos(i))
        actor.root.scale.setScalar(0.88)
        actor.act(i % 8 === 2 ? 'wave' : 'idle', 0.1)
      }
    crowd = batch(scene, extras)
  }
  let width = 0,
    height = 0
  const tilt = 0.65
  function frame(
    cam: T.OrthographicCamera,
    a: number,
    photo = false,
    wide = 0,
  ) {
    const h = Math.max(w.tall ? 11 : 7.7, (w.tall ? 10.3 : 16.6) / a)
    const size =
      (photo ? h : Math.max(h, w.tall ? 15 : 10.75)) *
      (1 + wide * (w.tall ? 0.85 : 0.46))
    cam.zoom = 1
    cam.left = (-size * a) / 2
    cam.right = -cam.left
    cam.bottom = -size / 2
    cam.top = -cam.bottom
    const y = photo ? 1.23 : 0.83
    cam.position.set(0, 30 * Math.sin(tilt) + y, 30 * Math.cos(tilt))
    cam.lookAt(0, y, 0)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  function draw(state: State) {
    const { phase, age, labels, shot, reduced } = state
    const W = canvas.clientWidth,
      H = canvas.clientHeight
    if (W !== width || H !== height) {
      width = W
      height = H
      renderer.setPixelRatio(Math.min(1.5, devicePixelRatio))
      renderer.setSize(width, height, false)
    }
    const intro = phase === 'intro',
      title = phase === 'title' || (intro && age < 2.8)
    const wide =
      intro && age >= 2.8
        ? reduced
          ? 1
          : clamp(Math.min(age - 2.8, 5.8 - age) * 2, 0, 1)
        : 0
    if (wide && !crowd) {
      fill()
      set.trees.position.y = -20
      fixed.update()
    }
    if (!wide && crowd) {
      crowd.dispose()
      crowd = undefined
      set.trees.position.y = 0
      fixed.update()
    }
    if (wide && crowd) {
      extras.children[34].position.z =
        5.01 + (reduced ? 0 : Math.max(0, 4.5 - age) * 2)
      crowd.update()
    }
    frame(camera, width / height, false, wide)
    const t = reduced ? 0 : title || !w.started ? age : w.time
    set.animate(t)
    const escaping = phase === 'walkoff' && w.left > 0
    const getaway = escaping ? (reduced ? 0.77 : Math.min(1, age / 1.58)) : 0
    const reveal = phase === 'reveal',
      found = reveal && labels.length === 1,
      win = found && labels[0] === shot?.answer
    const reactionShot = reveal && !found && age > 0.94
    const removeHelmet = reactionShot && labels.length === 12
    const take = reduced ? 1 : clamp((age - 1.23) / 1.05, 0, 1)
    const handoff = found ? clamp((age - 0.3) / 1.27, 0, 1) : 0
    const target = found
      ? shot!.people.find((p) => p.label === labels[0])!
      : w.me
    const finale = win && w.night === 3 && age > 2.7
    if (found && !reduced) {
      const zoom = clamp((age - 0.68) * 1.22, 0, 1)
      const ease = zoom * zoom * (3 - 2 * zoom)
      camera.zoom = 1 + ease * (w.tall ? 1.1 : 1.05)
      camera.position.x = (target.x + Math.sign(-target.x) * 0.44) * ease
      camera.position.z += target.z * ease
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    }
    burst.forEach((item, i) => {
      const t = age - 1.46
      if (!win || t < 0 || reduced) {
        item.position.y = -10
        return
      }
      item.position.set(
        target.x + Math.cos(i * 4) * t * 2.1,
        1.4 + (2.55 + (i % 8) * 0.41) * t - 4.2 * t * t,
        target.z + Math.sin(i * 4) * t,
      )
      item.rotation.set(i + t * 3, t * 6, i + t * 7)
    })
    const rx = w.tall ? 1.35 : 4.36,
      rz = w.Z + 2.97
    tray.position.y = pagdi.position.y = -10
    w.people.forEach((p, i) => {
      const actor = students[i],
        chosen =
          reveal &&
          labels.includes(shot!.people.find((a) => a.index === i)?.label ?? '')
      actor.root.position.set(p.x, 0, p.z)
      if (finale && p === w.others[0]) {
        actor.root.position.set(
          w.me.x + (w.me.x > 0 ? 1 : -1),
          0,
          w.me.z + 0.21,
        )
      }
      actor.act(
        p.pose,
        t,
        p.walk,
        p === w.me ? Math.max(0, w.lower - w.time) : 0,
      )
      if (finale && p === w.others[0]) {
        actor.body.rotation.z = w.me.x > 0 ? 0.39 : -0.39
        actor.limbs[w.me.x > 0 ? 0 : 1].arm.rotation.z = w.me.x > 0 ? -1.3 : 1.3
      }
      if (
        w.night === 2 &&
        p === w.others[0] &&
        p.changes[0]?.pose === 'dance' &&
        p.pose === 'idle'
      ) {
        const stretch = reduced
          ? 0.68
          : Math.sin(Math.PI * clamp((p.changes[0].at - w.time) / 0.7, 0, 1))
        actor.body.rotation.z -= stretch * 0.38
        for (const l of actor.limbs) l.elbow.rotation.x = -0.25 - stretch * 1.57
        actor.face(t, 0.85, 0, Math.sign(w.me.x - p.x))
      }
      if (w.night === 3 && p === w.others[3] && p.pose === 'dance') {
        actor.head.getWorldPosition(pagdi.position)
        pagdi.rotation.copy(actor.head.rotation)
        pagdi.rotation.z = actor.body.rotation.z
        actor.face(t, 1, 0, 0, 0.72)
      }
      if (p === w.others[5] && p.pose === 'wave') {
        const left = actor.limbs[0]
        left.elbow.rotation.x = -1.37
        left.hand.getWorldPosition(tray.position)
        tray.position.y += 0.091
        tray.rotation.y = t * 0.12
      }
      if (escaping && p === w.others[0]) {
        actor.root.position.set(rx - getaway * (rx + w.X + 1), 0, w.Z + 1.62)
        actor.root.rotation.y = -1.24
        actor.act('idle', t, reduced ? 0 : age * 22)
        actor.head.rotation.y = 1.17
        actor.head.rotation.x = -0.27
        actor.face(t, 0.87, 0, 1, 0.7)
        actor.limbs[1].arm.rotation.x = -1.6
        if (!reduced) {
          camera.zoom = 1.47
          camera.position.z += w.Z + 1.18
          camera.position.x = actor.root.position.x * 0.65
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
        }
      }
      if (chosen && handoff > 0.75) actor.limbs[0].arm.rotation.x = -1.6
      const circle = circles[i]
      circle.position.set(p.x, chosen ? 0.049 : -4, p.z)
      circle.rotation.x = -Math.PI / 2
    })
    const start =
      title && !intro && !reduced
        ? Math.pow(Math.max(0, 1 - age / 1.35), 3) * 2.2
        : 0
    const pos = title ? 0 : rx
    rider.bike.position.set(pos + start, 0, rz)
    rider.bike.rotation.y = title ? -0.71 : -1.33
    rider.bike.scale.setScalar(title ? 1 : 0.87)
    const riding = title || !found
    const side = target.x > 0 ? -1 : 1
    ravi.root.scale.setScalar(title ? 1.15 : 1)
    ravi.root.position.set(
      (pos + start + 0.11) * (1 - handoff) + (target.x + side * 0.94) * handoff,
      title ? 0.335 : riding ? 0.28 : 0,
      (rz - 0.13) * (1 - handoff) + (target.z + 0.27) * handoff,
    )
    ravi.root.rotation.y = title ? -0.32 : found ? -side * 1.45 : Math.PI
    ravi.act('idle', t, found && handoff < 1 ? age * 17 : 0)
    for (const l of ravi.limbs) l.leg.rotation.z = 0
    if (riding) {
      for (const l of ravi.limbs) {
        l.leg.rotation.x = -1.46
        l.leg.rotation.z = l.s * 0.44
        l.knee.rotation.x = 1.4
        l.arm.rotation.x = -1.2
      }
    }
    const [a, b] = ravi.limbs
    ravi.helmet.position.set(0, 0, 0)
    ravi.helmet.rotation.set(0, 0, 0)
    const sigh = clamp((state.misses || 0) / 3, 0, 1)
    ravi.face(t, 0, sigh * 0.45, 0)
    if (title) {
      const double =
        intro && age > 1.72 && !reduced ? Math.sin((age - 1.72) * 8) * 0.38 : 0
      ravi.face(
        t,
        intro && age > 1.8 ? 0.83 : 0.18,
        0,
        double * 3,
        intro && age < 1.31 && !reduced ? Math.abs(Math.sin(t * 13)) * 1.24 : 0,
      )
      ravi.body.rotation.y = double
    } else ravi.body.rotation.y = 0
    if (title) {
      ravi.head.rotation.x = 0.06 + 0.041 * Math.sin(t * 2)
      ravi.head.rotation.y = -0.147 + ravi.body.rotation.y
      ravi.head.rotation.z = 0.092 + 0.044 * Math.cos(t * 2)
      a.arm.rotation.set(-0.23, 0, -1.39)
      a.elbow.rotation.set(-0.24, 0, -1.82)
      b.arm.rotation.set(-1.27, 0, 0.09)
      b.elbow.rotation.set(-0.48, -0.37, -0.42)
      phone.rotation.set(0.25, 0.42, 0)
    } else if (reveal) {
      a.arm.rotation.x = -1.31
      b.arm.rotation.x = -1.13
      if (!labels.length) {
        a.arm.rotation.z = -1.87
        a.elbow.rotation.z = -1.36
      } else if (!found)
        b.arm.rotation.z = 1.27 + Math.sin((reduced ? 0 : age) * 8) * 0.8
    }
    if (reactionShot) {
      ravi.root.rotation.y = 0.032
      const s = reduced
        ? 0
        : Math.sin((age - 0.94) * 9.1) * Math.max(0, 1.94 - age)
      ravi.head.rotation.set(-0.02 + 0.18 * take, 0.27 * s, 0.11 * s)
      ravi.face(
        age,
        0.63 * (1 - take),
        take * (0.53 + 0.33 * sigh),
        s * 2,
        reduced ? 0 : Math.sin(age * 16) ** 2 * 0.74,
      )
      if (removeHelmet) {
        const lift = Math.sin(Math.PI * take)
        const slide = clamp((take - 0.27) / 0.73, 0, 1)
        ravi.helmet.position.set(
          -slide * 0.96,
          0.56 * lift - 0.33 * slide,
          -0.016 + slide * 0.38,
        )
        ravi.helmet.rotation.z = 0.72 * slide
        a.arm.rotation.set(-0.39, 0, -2.24 + 0.93 * slide)
        a.elbow.rotation.set(-0.21, 0, -0.94 + 0.916 * slide)
        b.arm.rotation.set(-1.29, 0, 0.43)
      }
    } else if (found) {
      ravi.face(age, win ? 0.19 : 0.81, win ? 0 : sigh * 0.55, side)
      ravi.head.rotation.y = side * 0.35
    }
    phone.scale.setScalar(title ? 1 : 0)
    bag.position.set(pos + start + 0.72, 0.99, rz - 0.62)
    bag.rotation.y = -0.4
    if (found) {
      bag.position.copy(ravi.root.position)
      bag.position.x -= side * 0.46
      bag.position.y = 0.866
      bag.position.z += 0.18
      if (handoff >= 1 && win) bag.position.x = target.x + side * 0.34
      if (handoff >= 1 && !win)
        bag.position.x += side * 0.33 * clamp((age - 1.72) * 3, 0, 1)
    }
    if (escaping)
      bag.position.set(rx - getaway * (rx + w.X + 1) - 0.35, 0.84, w.Z + 1.85)
    set.watch(reduced ? 0 : t + age, found || escaping, reduced)
    aroma.forEach((p, i) => {
      const f = (age * 1.35 + i / 6) % 1
      p.position.set(
        bag.position.x + Math.cos(i + f * 4) * 0.13,
        win && handoff >= 1 ? bag.position.y + 0.39 + f * 0.54 : -10,
        bag.position.z,
      )
    })
    band.forEach((actor, i) => {
      const x = parade(w) + (i - 1.5) * 1.01
      actor.root.position.set(
        win ? target.x + (i - 1.5) * 1.25 : x,
        0,
        win ? target.z - 2.8 : w.Z + 0.44,
      )
      actor.root.rotation.y = win ? 0 : 0.78
      actor.act(win ? 'up' : 'idle', win ? age : t, t * 10)
      if (win && !reduced)
        actor.limbs.forEach(
          (l) =>
            (l.elbow.rotation.z = l.s * (1.38 + 0.47 * Math.sin(age * 15))),
        )
    })
    if (title) {
      const ratio = width / height,
        tall = ratio < 0.91
      const center = tall ? 0.047 : -Math.min(1.46, ratio * 0.674)
      close.aspect = ratio
      close.fov = tall ? 55 : 36.5
      close.position.set(center, 1.54, rz + (tall ? 4.96 : 4.86))
      close.lookAt(center, tall ? 1.465 : 1.22, rz)
      close.updateProjectionMatrix()
    }
    if (reactionShot) {
      close.aspect = width / height
      close.fov = width < height ? 51 : 32
      close.position.set(rx - 0.21, 1.95, rz + 4.52)
      close.lookAt(rx - 0.21, 1.58, rz)
      close.updateProjectionMatrix()
    }
    if (scene.fog instanceof T.FogExp2)
      scene.fog.density = title || reactionShot ? 0.044 : 0
    live.update()
    streetLamp.position.set(-1.54, 2.56, rz + 1.46)
    streetLamp.intensity = title ? 6.5 : 0
    edgeLight.position.set(1.16, 2.4, rz - 0.71)
    edgeLight.intensity = title ? 6 : 0
    if (title || reactionShot) optics.render(scene, close)
    else renderer.render(scene, camera)
  }
  const project = (p: Point, y = 0, cam = camera, W = width, H = height) => {
    const v = new T.Vector3(p.x, y, p.z).project(cam)
    return { x: ((1 + v.x) * W) / 2, y: ((1 - v.y) * H) / 2 }
  }
  function ground(x: number, y: number) {
    const v = new T.Vector3(
      (2 * x) / width - 1,
      1 - (2 * y) / height,
      0,
    ).unproject(camera)
    return { x: v.x, z: v.z - v.y / Math.tan(tilt) }
  }
  function capture() {
    const W = w.tall ? 948 : 1376,
      H = w.tall ? 1092 : 726
    const cam = camera.clone()
    frame(cam, W / H, true)
    const marks = w.people.map((p) => project(p, 0, cam, W, H))
    const unit = W / (cam.right - cam.left)
    // Check silhouettes from the rider's side before printing the foot tags.
    const front = band
      .filter((a) => Math.abs(a.root.position.x) < w.X + 1)
      .map((a) => project(a.root.position, 0, cam, W, H))
    const obstacles = [
      ...front,
      ...w.props.slice(0, 2).map((p) => project(p, 0, cam, W, H)),
    ]
    const covered = (p: Point, q: Point) =>
      q.z > p.z && q.z - p.z < 1.66 && Math.abs(p.x - q.x) < 0.54
    const hidden = new Set(
      w.people.filter(
        (p) =>
          w.people.some((q) => covered(p, q)) ||
          band.some((a) => covered(p, a.root.position)) ||
          w.props.slice(0, 2).some((q) => covered(p, q)),
      ),
    )
    if (hidden.has(w.me)) throw Error('hidden')
    const labels = shuffle([...'ABCDEFGHIJKL'])
    const people: Subject[] = w.people.flatMap((p, i) =>
      hidden.has(p)
        ? []
        : [{ x: p.x, z: p.z, pose: p.pose, label: labels[i], index: i }],
    )
    // The photograph is from Ravi's side. Keep his own equipment out of frame.
    for (const node of [ravi.root, rider.bike, bag]) node.position.y -= 20
    live.update()
    const target = new T.WebGLRenderTarget(W, H, { samples: 4 })
    target.texture.colorSpace = T.SRGBColorSpace
    const buf = new Uint8Array(W * H * 4)
    try {
      renderer.setRenderTarget(target)
      renderer.render(scene, cam)
      renderer.readRenderTargetPixels(target, 0, 0, W, H, buf)
    } finally {
      renderer.setRenderTarget(null)
      target.dispose()
      for (const node of [ravi.root, rider.bike, bag]) node.position.y += 20
      live.update()
    }
    const cv = document.createElement('canvas')
    cv.width = W
    cv.height = H
    const ctx = cv.getContext('2d')!,
      im = ctx.createImageData(W, H)
    for (let i = 0; i < H; i++)
      im.data.set(buf.subarray(i * W * 4, (i + 1) * W * 4), (H - 1 - i) * W * 4)
    ctx.putImageData(im, 0, 0)
    const r = Math.round(unit * 0.174)
    ctx.font = 'bold ' + Math.round(1.42 * r) + 'px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const tags: { x: number; y: number }[] = []
    marks.forEach(({ x, y }, i) => {
      if (hidden.has(w.people[i])) return
      const best = [0, -0.38, 0.38, -0.62, 0.62, -0.78, 0.78]
        .map((d) => ({ x: x + d * unit, y: y + r * 1.25 }))
        .find(
          (tag) =>
            tags.every(
              (t) => Math.hypot(t.x - tag.x, t.y - tag.y) > r * 2.16,
            ) &&
            [...marks, ...obstacles].every(
              (q, j) =>
                i === j ||
                Math.abs(q.x - tag.x) > unit * 0.49 ||
                tag.y > q.y + r ||
                tag.y < q.y - unit * 1.59,
            ),
        )
      if (!best) throw Error('overlap')
      tags.push(best)
      if (best.x !== x) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(best.x, best.y)
        ctx.lineWidth = 3
        ctx.strokeStyle = '#fff5ce'
        ctx.stroke()
      }
      x = best.x
      y = best.y
      ctx.fillStyle = '#111627'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, 2 * Math.PI)
      ctx.fill()
      ctx.strokeStyle = '#fff5ce'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = '#fff'
      ctx.fillText(labels[i], x, y + 1)
    })
    return {
      people,
      answer: labels[w.people.indexOf(w.me)],
      image: cv.toDataURL('image/jpeg', 0.91),
    }
  }
  function dispose() {
    optics.dispose()
    set.dispose()
    crowd?.dispose()
    fixed.dispose()
    live.dispose()
    renderer.resetState()
    renderer.dispose()
  }
  return { draw, project, ground, capture, dispose }
}
