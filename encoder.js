import * as mp4 from "mp4-muxer";
import * as webm from "webm-muxer";
export async function exportFilm(canvas, seconds, track, draw) {
  const { width, height } = canvas,
    fps = 24,
    count = seconds * fps;
  const config = {
    width,
    height,
    framerate: fps,
    bitrate: Math.round(width * height * 6.5),
    codec: "avc1.640028",
  };
  const useMP4 =
    !track && (await VideoEncoder.isConfigSupported(config)).supported;
  if (!useMP4) config.codec = "vp8";
  const lib = useMP4 ? mp4 : webm;
  const target = new lib.ArrayBufferTarget();
  const channels = track ? Math.min(2, track.numberOfChannels) : 0;
  const mux = new lib.Muxer({
    target,
    video: { width, height, frameRate: fps, codec: useMP4 ? "avc" : "V_VP8" },
    ...(useMP4 ? { fastStart: "in-memory" } : {}),
    ...(track
      ? {
          audio: {
            codec: "A_OPUS",
            sampleRate: 48000,
            numberOfChannels: channels,
          },
        }
      : {}),
  });
  let failure;
  const error = (e) => (failure = e);
  const video = new VideoEncoder({
    output: (chunk, meta) => mux.addVideoChunk(chunk, meta),
    error,
  });
  let audio;
  try {
    video.configure(config);
    let offset = 0;
    if (track) {
      audio = new AudioEncoder({
        output: (chunk, meta) => mux.addAudioChunk(chunk, meta),
        error,
      });
      audio.configure({
        codec: "opus",
        sampleRate: 48000,
        numberOfChannels: channels,
        bitrate: 128000,
      });
    }
    const stamp = (i) => Math.round((i * 1e6) / fps);
    for (let i = 0; i < count; i++) {
      if (failure) throw failure;
      draw(i / count);
      const f = new VideoFrame(canvas, {
        timestamp: stamp(i),
        duration: stamp(i + 1) - stamp(i),
      });
      try {
        video.encode(f, { keyFrame: i % 48 === 0 });
      } finally {
        f.close();
      }
      while (track && offset < (i + 1) * 2000) {
        const data = new Float32Array(960 * channels);
        for (let c = 0; c < channels; c++) {
          const input = track.getChannelData(c);
          for (let j = 0; j < 960; j++) {
            const n = offset + j,
              pos = (n * track.sampleRate) / 48000,
              idx = Math.floor(pos),
              a = pos - idx;
            data[c * 960 + j] =
              (input[idx % input.length] * (1 - a) +
                input[(idx + 1) % input.length] * a) *
              0.9 *
              Math.min(1, (seconds * 48000 - n) / 24000);
          }
        }
        const samples = new AudioData({
          timestamp: Math.round((offset * 1e6) / 48000),
          format: "f32-planar",
          numberOfChannels: channels,
          numberOfFrames: 960,
          sampleRate: 48000,
          data,
        });
        audio.encode(samples);
        samples.close();
        offset += 960;
      }
      if (i % 3 === 0) await new Promise((r) => setTimeout(r, 0));
      while (video.encodeQueueSize > 3 && !failure)
        await new Promise((r) => setTimeout(r, 6));
    }
    await video.flush();
    await audio?.flush();
    if (failure) throw failure;
    mux.finalize();
    return new Blob([target.buffer], {
      type: useMP4 ? "video/mp4" : "video/webm",
    });
  } finally {
    if (video.state !== "closed") video.close();
    if (audio && audio.state !== "closed") audio.close();
  }
}
