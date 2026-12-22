import type { Pose } from './game'
import type {
  PoseLandmarker,
  NormalizedLandmark,
} from '@mediapipe/tasks-vision'
export let camPose: Pose = 'idle',
  active = false
let stream: MediaStream | undefined,
  model: PoseLandmarker | undefined,
  session = 0,
  timer = 0
const video = document.querySelector('video')!,
  panel = document.getElementById('preview')!
const hide = document.getElementById('hideCam')!
hide.onclick = () => {
  video.hidden = !video.hidden
  hide.textContent = video.hidden ? 'Show' : 'Hide'
}
export function stop() {
  session++
  active = false
  camPose = 'idle'
  clearInterval(timer)
  stream?.getTracks().forEach((track) => track.stop())
  stream = undefined
  video.srcObject = null
  panel.hidden = true
  model?.close()
  model = undefined
}
function read(a?: NormalizedLandmark[]): Pose | null {
  if (!a || [11, 12, 15, 16].some((i) => a[i].visibility < 0.56)) return null
  const d = Math.abs(a[11].x - a[12].x) * 0.14
  const l = a[15].y < a[11].y - d,
    r = a[16].y < a[12].y - d
  return l && r ? 'up' : l || r ? 'wave' : 'idle'
}
async function load(id: number) {
  const feed = await navigator.mediaDevices.getUserMedia({
    video: { width: 480, height: 360, facingMode: 'user' },
    audio: false,
  })
  if (session !== id) {
    feed.getTracks().forEach((t) => t.stop())
    return
  }
  stream = feed
  video.srcObject = feed
  await video.play()
  const { FilesetResolver, PoseLandmarker } =
    await import('@mediapipe/tasks-vision')
  const runtime = await FilesetResolver.forVisionTasks('/wasm')
  if (session !== id) return
  const task = await PoseLandmarker.createFromOptions(runtime, {
    baseOptions: { modelAssetPath: '/pose.task' },
    runningMode: 'VIDEO',
    numPoses: 1,
  })
  if (session !== id) {
    task.close()
    return
  }
  model = task
  active = true
  panel.hidden = false
  let prev: Pose = 'idle',
    start = 0,
    valid = 0
  timer = window.setInterval(() => {
    if (video.readyState < 2 || document.hidden) {
      camPose = 'idle'
      return
    }
    const t = performance.now()
    try {
      const p = read(task.detectForVideo(video, t).landmarks[0])
      if (p === null) {
        if (t - valid > 300) camPose = 'idle'
        return
      }
      valid = t
      if (prev !== p) {
        prev = p
        start = t
      }
      if (t - start > 115) camPose = p
    } catch {
      camPose = 'idle'
    }
  }, 74)
}
export async function start() {
  stop()
  let deadline = 0
  try {
    await Promise.race([
      load(session),
      new Promise((_, reject) => {
        deadline = window.setTimeout(reject, 20000)
      }),
    ])
  } finally {
    clearTimeout(deadline)
  }
}
