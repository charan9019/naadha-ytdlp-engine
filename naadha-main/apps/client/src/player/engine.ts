import { audioContextManager } from "@/lib/audioContextManager";
import { getSource } from "./sources";
import { refKey, type TrackRef } from "./types";

const CACHE_MAX = 3;

/**
 * Solo playback engine.
 * It does NOT build its own audio graph: it plays through the same shared AudioContext,
 * input node, master gain, mute and analyser that Rooms use (lib/audioContextManager).
 * One graph, two ways of feeding it. Only one feeder plays at a time (see store.ts).
 */
class SoloEngine {
  private cache = new Map<string, AudioBuffer>();
  private pending = new Map<string, Promise<AudioBuffer>>();
  private node: AudioBufferSourceNode | null = null;
  private startedAt = 0;
  private offset = 0;
  private playing = false;
  private currentKey: string | null = null;
  private dur = 0;
  private seq = 0;
  onEnded: (() => void) | null = null;

  get key() {
    return this.currentKey;
  }
  get isPlaying() {
    return this.playing;
  }
  get duration() {
    return this.dur;
  }

  async load(ref: TrackRef): Promise<AudioBuffer> {
    const key = refKey(ref);
    const hit = this.cache.get(key);
    if (hit) {
      this.cache.delete(key);
      this.cache.set(key, hit); // most recently used goes last
      return hit;
    }
    const inflight = this.pending.get(key);
    if (inflight) return inflight;
    const p = (async () => {
      const data = await getSource(ref.sourceId).getAudio(ref.id);
      const buf = await audioContextManager.decodeAudioData(data);
      this.cache.set(key, buf);
      while (this.cache.size > CACHE_MAX) {
        const oldest = [...this.cache.keys()].find((k) => k !== this.currentKey);
        if (!oldest) break;
        this.cache.delete(oldest);
      }
      return buf;
    })().finally(() => this.pending.delete(key));
    this.pending.set(key, p);
    return p;
  }

  prefetch(ref: TrackRef) {
    void this.load(ref).catch(() => {});
  }

  forget(ref: TrackRef) {
    this.cache.delete(refKey(ref));
  }

  private halt() {
    const n = this.node;
    if (!n) return;
    n.onended = null; // a manual stop must not look like "song finished"
    try {
      n.stop();
    } catch {
      /* already stopped */
    }
    try {
      n.disconnect();
    } catch {
      /* already disconnected */
    }
    this.node = null;
  }

  /** Start (or restart) a track at `offset` seconds. Returns false if a newer call replaced this one. */
  async start(ref: TrackRef, offset = 0): Promise<boolean> {
    const my = ++this.seq;
    await audioContextManager.resume(); // needs a user gesture the first time
    const buf = await this.load(ref);
    if (my !== this.seq) return false;

    this.halt();
    const ctx = audioContextManager.getContext();
    const n = audioContextManager.createBufferSource();
    n.buffer = buf;
    n.connect(audioContextManager.getInputNode());
    const off = Math.min(Math.max(0, offset), Math.max(0, buf.duration - 0.05));
    n.onended = () => {
      if (this.node !== n) return;
      this.node = null;
      this.playing = false;
      this.offset = 0;
      this.onEnded?.();
    };
    n.start(0, off);
    this.node = n;
    this.startedAt = ctx.currentTime - off;
    this.offset = off;
    this.playing = true;
    this.currentKey = refKey(ref);
    this.dur = buf.duration;
    return true;
  }

  position(): number {
    if (!this.playing) return this.offset;
    return Math.min(this.dur, Math.max(0, audioContextManager.getContext().currentTime - this.startedAt));
  }

  pause() {
    if (this.playing) this.offset = this.position();
    this.seq++;
    this.halt();
    this.playing = false;
  }

  /** Set where the next play will begin, without playing (used for seeking while paused and for restore). */
  setOffset(sec: number, key: string | null = this.currentKey, dur = this.dur) {
    this.offset = Math.max(0, sec);
    this.currentKey = key;
    this.dur = dur;
  }

  stop() {
    this.seq++;
    this.halt();
    this.playing = false;
    this.offset = 0;
  }
}

export const soloEngine = new SoloEngine();
