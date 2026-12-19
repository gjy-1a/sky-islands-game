import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const touch = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches;
export const qualities = ['流畅', '均衡', '精致'];

export function createGraphics(canvas, scene, camera, preferences) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: !touch, powerPreference: 'high-performance'
  });
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const supportsHDR = renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  let level = qualities.includes(preferences.quality) ? qualities.indexOf(preferences.quality) : touch ? 1 : 2;
  let bloom = supportsHDR && (typeof preferences.bloom === 'boolean' ? preferences.bloom : level === 2);
  let composer, scale = 1, seconds = 0, frames = 0, good = 0;
  function disposePost() {
    if (!composer) return;
    for (const pass of composer.passes) pass.dispose();
    composer.dispose();
    composer = undefined;
  }
  function resize() {
    const w = Math.max(innerWidth, 1), h = Math.max(innerHeight, 1);
    const pixels = (touch ? [430000, 800000, 1550000] : [880000, 1600000, 3600000])[level];
    const ratio = Math.min(devicePixelRatio || 1, [1.05, 1.55, 2][level], Math.sqrt(pixels / (w * h))) * scale;
    renderer.setDrawingBufferSize(w, h, ratio);
    renderer.shadowMap.enabled = level === 2;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (composer) {
      // Render targets use backing pixels directly so a resize allocates only once.
      composer.setSize(Math.floor(w * ratio), Math.floor(h * ratio));
    }
    seconds = frames = 0;
  }
  function render() {
    if (!bloom) return renderer.render(scene, camera);
    if (!composer) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(1);
      composer.setSize(canvas.width, canvas.height);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(canvas.width, canvas.height), 0.22, 0.48, 0.88));
      composer.addPass(new OutputPass());
    }
    composer.render();
  }
  function sample(dt) {
    // Ignore app switches and a single shader compilation stall. Hysteresis prevents oscillation.
    if (!touch || level !== 1 || dt <= 0 || dt > 0.5) return;
    frames++;
    seconds += dt;
    if (seconds < 2 || frames < 12) return;
    const fps = frames / seconds;
    good = fps > 52 ? good + 1 : 0;
    const next = fps < 29 ? Math.max(0.7, scale - 0.1) : good >= 3 ? Math.min(1, scale + 0.1) : scale;
    if (next !== scale) { scale = next; good = 0; resize(); }
    seconds = frames = 0;
  }
  resize();
  addEventListener('resize', resize);
  return {
    renderer, render, sample, supportsHDR,
    get quality() { return qualities[level]; },
    get bloom() { return bloom; },
    toggleBloom() {
      bloom = supportsHDR && !bloom;
      if (!bloom) disposePost();
    },
    cycle() {
      level = (level + 1) % qualities.length;
      scale = 1;
      good = 0;
      bloom = supportsHDR && level === 2;
      if (!bloom) disposePost();
      resize();
    },
  };
}
