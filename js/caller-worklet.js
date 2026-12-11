/* AudioWorklet-Prozessor für den eigenen Caller: sammelt Mono-Samples abseits des Main-Threads. */
class CallerCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0]?.[0];
    if (ch && ch.length) this.port.postMessage(new Float32Array(ch));
    return true;
  }
}
registerProcessor('caller-capture', CallerCaptureProcessor);
