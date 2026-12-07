// The camera and the face tracker, for as long as webcam tracking is on. The picture goes from the camera to a worker
// in this page (public/webcam: MediaPipe's face landmarker) and nowhere else; only what `onFace` is given leaves.
// From the Studio's ui/studio/plugins/webcam/index.js (start): every resource is owned here until stop.
import { faceToControls, type FaceControls, type Head } from './faceControls.ts';

const LOST_AFTER_MS = 500, FRAME_EVERY_MS = 50;

/** Resolves to `stop` once the camera is open. `onFace(null)` says the face was lost; `ended(why)` that tracking stopped itself. */
export async function startWebcam(onFace: (face: FaceControls | null) => void, status: (text: string) => void, ended: (why: string) => void): Promise<() => void> {
  const worker = new Worker(new URL('webcam/worker.js', document.baseURI));
  let stream: MediaStream | undefined, video: HTMLVideoElement | undefined, tick = 0, closed = false, busy = false, seenAt = 0, seen = false, rest: Head | undefined;
  const stop = () => {
    if (closed) return;
    closed = true;
    clearInterval(tick);
    worker.onmessage = worker.onerror = null;
    worker.terminate();
    stream?.getTracks().forEach(t => { t.onended = null; t.stop(); });
    if (video) { video.pause(); video.srcObject = null; }
  };
  const fail = (why: string) => { if (!closed) { stop(); ended(why); } };
  try {
    await new Promise<void>((ready, refuse) => {
      const timer = setTimeout(() => refuse(new Error('The face tracker took too long to load.')), 30000);
      worker.onerror = e => { clearTimeout(timer); refuse(new Error(e.message || 'The face tracker did not load.')); };
      worker.onmessage = ({ data }) => { clearTimeout(timer); if (data.type === 'ready') ready(); else refuse(new Error(data.message)); };
      worker.postMessage({ type: 'init' });
    });
    worker.onerror = e => fail(`Tracking stopped: ${e.message}`);
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, frameRate: { ideal: 30, max: 30 } }, audio: false });
    if (closed) throw new Error('The face tracker stopped while the camera was opening.');      // the worker may fail while the permission prompt is up
    video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: stream });
    await video.play();
    stream.getTracks().forEach(t => { t.onended = () => fail('The camera was disconnected.'); });
    worker.onmessage = ({ data }) => {
      if (closed) return;
      busy = false;
      if (data.type === 'error') return fail(`Tracking stopped: ${data.message}`);
      const face = data.type === 'result' ? faceToControls(data.result, rest) : null;
      if (!face) return;
      if (!rest) { rest = face.head; return; }          // the first pose seen is "facing the camera"
      seenAt = performance.now(); seen = true;
      onFace(face);
      status('Tracking your face.');
    };
    const camera = video;
    tick = window.setInterval(() => {                   // one frame in flight; a face not seen for a while lets her go
      if (closed) return;
      if (seen && performance.now() - seenAt > LOST_AFTER_MS) { seen = false; onFace(null); status('Looking for your face…'); }
      if (busy || camera.readyState < 2) return;
      busy = true;
      createImageBitmap(camera).then(image => {
        if (closed) return image.close();
        try { worker.postMessage({ type: 'frame', image, time: performance.now() }, [image]); }
        catch (e) { image.close(); fail(`Tracking stopped: ${e instanceof Error ? e.message : e}`); }
      }, () => { busy = false; });
    }, FRAME_EVERY_MS);
    status('Looking for your face…');
    return stop;
  } catch (e) { stop(); throw e; }
}
