import { toast } from "sonner";
import { type StudioSnapshot, scheduleRevoke, useStudioStore } from "./studio-store";
import { getShareUrl } from "./style-url";

/** Live webcam stream. Module-level so any component can start/stop the camera. */
let webcamStream: MediaStream | null = null;
let preWebcamSource: { mediaType: "image" | "video" | "procedural"; animated: boolean } | null =
  null;

export function getWebcamStream(): MediaStream | null {
  return webcamStream;
}

export function loadImageFile(file: File, message = "Uploaded image") {
  const url = URL.createObjectURL(file);
  useStudioStore.getState().setSource({ mediaType: "image", mediaUrl: url, animated: false });
  toast.success(message, { description: file.name });
}

export function loadVideoFile(file: File, message = "Uploaded video") {
  const url = URL.createObjectURL(file);
  useStudioStore.getState().setSource({ mediaType: "video", mediaUrl: url, animated: true });
  toast.success(message, { description: file.name });
}

/** Handles a dropped file: images and videos load, anything else is ignored. */
export function loadDroppedFile(file: File) {
  if (file.type.startsWith("image/")) loadImageFile(file, "Loaded image into workspace");
  else if (file.type.startsWith("video/")) loadVideoFile(file, "Loaded video into workspace");
}

export function stopWebcam() {
  webcamStream?.getTracks().forEach((track) => {
    track.stop();
  });
  webcamStream = null;
}

export async function toggleWebcam() {
  const store = useStudioStore.getState();
  if (store.isWebcamActive) {
    stopWebcam();
    store.setWebcamActive(false);
    const prev = preWebcamSource;
    preWebcamSource = null;
    if (prev) {
      store.setSource({
        mediaType: prev.mediaType,
        animated: prev.mediaType !== "image" && prev.animated,
      });
    }
    toast.info("Webcam disconnected");
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    const current = useStudioStore.getState().source;
    preWebcamSource = { mediaType: current.mediaType, animated: current.animated };
    webcamStream = stream;
    store.setSource({ mediaType: "video", animated: true });
    store.setWebcamActive(true);
    toast.success("Live webcam connected!");
  } catch (err) {
    console.error("Failed to access webcam:", err);
    toast.error("Could not access webcam. Please check permissions.");
  }
}

/** Whether the original/split views make sense for the current source. */
export function canCompare(): boolean {
  const { source, isWebcamActive } = useStudioStore.getState();
  return source.mediaType !== "procedural" || isWebcamActive;
}

export function toggleOriginal() {
  if (!canCompare()) {
    toast.info("Original view is not applicable for procedural patterns");
    return;
  }
  const { isViewingOriginal, setViewingOriginal, setSplitView } = useStudioStore.getState();
  const next = !isViewingOriginal;
  if (next) setSplitView(false);
  setViewingOriginal(next);
}

/** Shared by the header button and the `s` hotkey so both obey the same rules. */
export function toggleSplit() {
  if (!canCompare()) {
    toast.info("Split view is not applicable for procedural patterns");
    return;
  }
  const { setViewingOriginal, setSplitView } = useStudioStore.getState();
  setViewingOriginal(false);
  setSplitView((prev) => !prev);
}

const UNDO_WINDOW_MS = 8000;

/** Resets everything, but keeps the previous state around long enough to undo it. */
export function resetStudio() {
  const store = useStudioStore.getState();
  const wasWebcam = store.isWebcamActive;
  if (wasWebcam) {
    stopWebcam();
    store.setWebcamActive(false);
  }

  const snapshot: StudioSnapshot = {
    style: store.style,
    frame: store.frame,
    source: store.source,
    activePresetId: store.activePresetId,
  };
  store.resetAll();

  // The replaced blob URL must outlive the undo toast, then it is released.
  let undone = false;
  window.setTimeout(() => {
    if (!undone) scheduleRevoke(snapshot.source.mediaUrl, 0);
  }, UNDO_WINDOW_MS + 500);

  toast.info("Settings reset to defaults", {
    duration: UNDO_WINDOW_MS,
    action: {
      label: "Undo",
      onClick: () => {
        undone = true;
        const { source } = useStudioStore.getState();
        // A webcam stream can't be resumed, so only its look comes back.
        useStudioStore.getState().restoreSnapshot(wasWebcam ? { ...snapshot, source } : snapshot);
      },
    },
  });
}

export async function copyShareLink() {
  try {
    await navigator.clipboard.writeText(getShareUrl());
    toast.success("Style link copied", { description: "Opens with this style on any image." });
  } catch {
    toast.error("Could not copy the link.");
  }
}

export function randomizeStudio() {
  const { pattern, paletteName } = useStudioStore.getState().randomize();
  toast.success(`Randomized: ${pattern.toUpperCase()} • ${paletteName}`);
}
