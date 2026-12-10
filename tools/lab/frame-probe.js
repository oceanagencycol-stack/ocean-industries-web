// Ocean · sonda de cuadros v2: fps, p50/p95, draw calls, instancias, cambios de programa, pasadas (framebuffers)
// y subidas de textura por cuadro. Envuelve WebGL del hilo principal durante N cuadros y lo restaura.
// Pegar en javascript_tool con `await ` delante. Correr con la escena en movimiento (después de entrar / scrollear).
// Pista: draws = 0 con la escena animando + canvas con offscreen = render en un Web Worker (OffscreenCanvas).
(async (FRAMES = 90) => {
  const protos = [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype].filter(Boolean);
  const names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'useProgram', 'bindFramebuffer', 'texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'texImage3D', 'linkProgram'];
  const c = Object.fromEntries(names.map((n) => [n, 0])); let inst = 0; const saved = [];
  for (const p of protos) for (const n of names) { const f = p[n]; if (!f) continue; saved.push([p, n, f]);
    p[n] = function (...a) { c[n]++; if (n === 'drawElementsInstanced') inst += a[4] || 0; if (n === 'drawArraysInstanced') inst += a[3] || 0; return f.apply(this, a); }; }
  const times = []; let last = performance.now();
  try {
    await new Promise((done) => { let i = 0; const step = (t) => { times.push(t - last); last = t; if (++i < FRAMES) requestAnimationFrame(step); else done(); }; requestAnimationFrame(step); });
  } finally { for (const [p, n, f] of saved) p[n] = f; }
  times.shift(); const s = [...times].sort((a, b) => a - b); const avg = times.reduce((x, y) => x + y, 0) / times.length;
  const per = (n) => +(c[n] / FRAMES).toFixed(1);
  let offscreen = 0; for (const cv of document.querySelectorAll('canvas')) { try { cv.getContext('webgl2') || cv.getContext('webgl'); } catch (e) { if (e.name === 'InvalidStateError') offscreen++; } }
  const draws = +(per('drawElements') + per('drawArrays') + per('drawElementsInstanced') + per('drawArraysInstanced')).toFixed(1);
  return {
    frames: FRAMES, fps: +(1000 / avg).toFixed(1), p50ms: +s[Math.floor(s.length * 0.5)].toFixed(1), p95ms: +s[Math.floor(s.length * 0.95)].toFixed(1), maxMs: +s.at(-1).toFixed(1),
    perFrame: { draws, instancedDraws: +(per('drawElementsInstanced') + per('drawArraysInstanced')).toFixed(1), instances: Math.round(inst / FRAMES), programs: per('useProgram'), fbBinds: per('bindFramebuffer'), texUploads: +(per('texImage2D') + per('texSubImage2D') + per('compressedTexImage2D') + per('texImage3D')).toFixed(1) },
    programsLinked: c.linkProgram, offscreenCanvases: offscreen, workerHint: draws === 0 && offscreen > 0, dpr: devicePixelRatio, vw: innerWidth, vh: innerHeight,
  };
})()
