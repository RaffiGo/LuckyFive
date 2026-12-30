// Dünne Hülle um den C64-Emulatorkern (c64.wasm aus dem npm-Paket c64-ready, GPL).
// Die Speicheradressen sind durch den kompilierten Kern vorgegeben.
const C64_W = 384, C64_H = 272;

async function createC64(wasmBytes, sampleRate = 44100) {
  const HEAP_PTR = 5583504, HEAP_BASE = 10826544;
  const memory = new WebAssembly.Memory({ initial: 256 });
  const env = {
    memory,
    table: new WebAssembly.Table({ initial: 512, maximum: 512, element: 'anyfunc' }),
    emscripten_get_sbrk_ptr: () => HEAP_PTR,
    emscripten_resize_heap: size => {
      try { memory.grow(Math.max(0, Math.ceil((size - memory.buffer.byteLength) / 65536)) + 32); return 1; }
      catch { return 0; }
    },
    emscripten_memcpy_big: (dest, src, n) => { new Uint8Array(memory.buffer).copyWithin(dest, src, src + n); return dest; },
    setTempRet0() {},
    emscripten_asm_const_iii: () => 0,
  };
  const wasi_snapshot_preview1 = {
    fd_write(fd, iov, count, out) {
      const v = new DataView(memory.buffer);
      let n = 0;
      for (let i = 0; i < count; i++) n += v.getUint32(iov + i * 8 + 4, true);
      v.setUint32(out, n, true);
      return 0;
    },
  };
  const { instance } = await WebAssembly.instantiate(wasmBytes, { env, wasi_snapshot_preview1 });
  const x = instance.exports;
  new DataView(memory.buffer).setUint32(HEAP_PTR, HEAP_BASE, true);
  x.__wasm_call_ctors();
  x.c64_init();
  x.sid_setSampleRate(sampleRate);
  x.debugger_play();

  const withData = (data, fn) => {
    const p = x.malloc(data.length);
    new Uint8Array(memory.buffer).set(data, p);
    try { fn(p, data.length); } finally { x.free(p); }
  };
  return {
    // true, wenn ein neues Bild fertig ist
    run: ms => !!x.debugger_update(ms),
    pixels: () => new Uint8ClampedArray(memory.buffer, x.c64_getPixelBuffer(), C64_W * C64_H * 4),
    audio: () => new Float32Array(memory.buffer, x.sid_getAudioBuffer(), 4096).slice(),
    key: (k, down) => down ? x.keyboard_keyPressed(k) : x.keyboard_keyReleased(k),
    peek: a => x.c64_ramRead(a),
    insertDisk: d => withData(d, (p, n) => { x.c64_setDriveEnabled(1); x.c64_insertDisk(p, n); }),
    runProgram: d => withData(d, (p, n) => x.c64_loadPRG(p, n, 1)),
    save() {
      const p = x.c64_getSnapshot(), n = x.c64_getSnapshotSize();
      return new Uint8Array(memory.buffer, p, n).slice();
    },
    restore: d => { x.c64_reset(); withData(d, (p, n) => x.c64_loadSnapshot(p, n)); },
  };
}
