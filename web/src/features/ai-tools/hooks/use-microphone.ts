import { useCallback, useEffect, useRef, useState } from 'react';

export type MicrophoneStatus = 'idle' | 'requesting' | 'granted' | 'denied';

const meterIntervalMs = 120;
const meterGain = 4;

function rmsLevel(samples: Uint8Array): number {
  let sum = 0;
  for (const sample of samples) {
    const centered = (sample - 128) / 128;
    sum += centered * centered;
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * meterGain);
}

export function useMicrophone() {
  const [status, setStatus] = useState<MicrophoneStatus>('idle');
  const [level, setLevel] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const meterRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (meterRef.current !== null) window.clearInterval(meterRef.current);
    meterRef.current = null;
    streamRef.current?.getTracks().forEach((track) => {
      track.stop();
    });
    streamRef.current = null;
    void contextRef.current?.close();
    contextRef.current = null;
    setLevel(0);
  }, []);

  useEffect(() => stop, [stop]);

  function startMeter(stream: MediaStream) {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    contextRef.current = context;
    meterRef.current = window.setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      setLevel(rmsLevel(samples));
    }, meterIntervalMs);
  }

  async function request(): Promise<boolean> {
    stop();
    setStatus('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;
      startMeter(stream);
      setStatus('granted');
      return true;
    } catch {
      stop();
      setStatus('denied');
      return false;
    }
  }

  return {
    status,
    level,
    request,
    release: () => {
      stop();
      setStatus('idle');
    },
  };
}
