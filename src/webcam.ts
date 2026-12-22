import type { Pose } from './game'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { CameraPose } from './cameraPose'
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
async function load(id: number, playing: () => boolean) {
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
  let reader: CameraPose | undefined
  timer = window.setInterval(() => {
    if (video.readyState < 2 || document.hidden || !playing()) {
      reader = undefined
      camPose = 'idle'
      return
    }
    const t = performance.now()
    try {
      reader ??= new CameraPose()
      camPose = reader.read(task.detectForVideo(video, t).landmarks[0], t)
    } catch {
      reader = undefined
      camPose = 'idle'
    }
  }, 74)
}
export async function start(playing: () => boolean) {
  stop()
  let deadline = 0
  try {
    await Promise.race([
      load(session, playing),
      new Promise((_, reject) => {
        deadline = window.setTimeout(reject, 20000)
      }),
    ])
  } finally {
    clearTimeout(deadline)
  }
}
