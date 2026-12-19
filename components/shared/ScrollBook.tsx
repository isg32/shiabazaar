"use client";

import { useRef, useEffect } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/*
 * Homepage "New Arrivals" 3D stack of hardcover books. Scroll spins the stack
 * (and fans the books slightly); it also floats gently, tilts toward the
 * pointer, and stops rendering while off screen. No external assets: the
 * leather grain, ruled page edges and gold cover ornament are canvas textures.
 */

const GOLD = 0xc9a227;

// ── Procedural textures ────────────────────────────────────────────

function canvasTexture(size: [number, number], draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = size[0];
  c.height = size[1];
  draw(c.getContext("2d")!, size[0], size[1]);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Fine horizontal page lines for the fore-edge / head / tail of the page block. */
function pageEdgeTexture() {
  const t = canvasTexture([16, 256], (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = `rgba(90,70,40,${y % 8 === 0 ? 0.32 : 0.14})`;
      ctx.fillRect(0, y, w, 1);
    }
  });
  return t;
}

/** Leather grain as a bump map. */
function grainTexture() {
  const t = canvasTexture([256, 256], (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 110 + Math.random() * 100;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, false);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

/** Gold Islamic-geometric cover ornament (transparent background). */
function ornamentTexture() {
  return canvasTexture([512, 512], (ctx, w) => {
    const g = "#e2c15a";
    ctx.strokeStyle = g;
    ctx.fillStyle = g;
    ctx.lineJoin = "round";
    const c = w / 2;

    ctx.lineWidth = 10;
    ctx.strokeRect(26, 26, w - 52, w - 52);
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, w - 92, w - 92);

    // corner quarter-circles
    ctx.lineWidth = 5;
    for (const [x, y, a] of [[46, 46, 0], [w - 46, 46, 0.5], [w - 46, w - 46, 1], [46, w - 46, 1.5]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, 46, a * Math.PI, (a + 0.5) * Math.PI);
      ctx.stroke();
    }

    // eight-point star (two squares) with concentric rings
    ctx.lineWidth = 8;
    for (const rot of [0, Math.PI / 4]) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(rot);
      ctx.strokeRect(-110, -110, 220, 220);
      ctx.restore();
    }
    ctx.lineWidth = 5;
    for (const r of [150, 96, 52]) {
      ctx.beginPath();
      ctx.arc(c, c, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(c, c, 14, 0, Math.PI * 2);
    ctx.fill();
    // petals
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate((i * Math.PI) / 4);
      ctx.beginPath();
      ctx.ellipse(0, -74, 10, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });
}

function shadowBlobTexture() {
  return canvasTexture([256, 256], (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(0.55, "rgba(0,0,0,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  }, false);
}

// ── Component ──────────────────────────────────────────────────────

export function ScrollBook() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => ({ w: mount.clientWidth || 400, h: mount.clientHeight || 320 });
    const { w: W, h: H } = size();

    // ── Renderer ──────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 50);
    camera.position.set(0, 2.1, 4.8);
    camera.lookAt(0, 0.05, 0);

    // ── Light: soft studio reflections + a warm key with shadows ──
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.42;
    pmrem.dispose();

    scene.add(new THREE.AmbientLight(0xfff5e6, 0.35));
    const key = new THREE.DirectionalLight(0xfff0d8, 1.8);
    key.position.set(4, 7, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -4;
    key.shadow.camera.right = key.shadow.camera.top = 4;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xcc785c, 0.55); // echoes the coral brand
    fill.position.set(-4, 2, 2);
    scene.add(fill);

    // ── Shared textures ───────────────────────────────────────────
    const pageEdge = pageEdgeTexture();
    const grain = grainTexture();
    const ornament = ornamentTexture();
    const blob = shadowBlobTexture();

    const goldMat = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.38, metalness: 0.85 });
    const ornamentMat = new THREE.MeshStandardMaterial({
      map: ornament, transparent: true, roughness: 0.32, metalness: 0.8,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x9a1b2a, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });

    function addMesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

    // ── One hardcover book: covers, spine + bands, page block ─────
    // Lies flat: x = width (spine at -x), y = thickness, z = depth.
    function makeBook(w: number, h: number, d: number, cover: number, page: number, ribbon: boolean) {
      const book = new THREE.Group();
      const ct = 0.034;        // cover board thickness
      const sp = ct * 1.5;     // spine thickness
      const coverMat = new THREE.MeshPhysicalMaterial({
        color: cover, roughness: 0.6, metalness: 0.02,
        clearcoat: 0.28, clearcoatRoughness: 0.5, bumpMap: grain, bumpScale: 0.9,
      });

      // front + back boards, rounded edges
      addMesh(book, new RoundedBoxGeometry(w, ct, d, 3, 0.012), coverMat, 0, h / 2 - ct / 2);
      addMesh(book, new RoundedBoxGeometry(w, ct, d, 3, 0.012), coverMat, 0, -(h / 2 - ct / 2));
      // spine
      addMesh(book, new RoundedBoxGeometry(sp, h, d, 3, 0.015), coverMat, -w / 2 + sp / 2, 0);

      // page block, inset from the boards. Face order: +x, -x, +y, -y, +z, -z
      const x0 = -w / 2 + sp, x1 = w / 2 - 0.035;
      const edge = new THREE.MeshStandardMaterial({ color: page, map: pageEdge, roughness: 0.92 });
      const plain = new THREE.MeshStandardMaterial({ color: page, roughness: 0.95 });
      const pages = new THREE.Mesh(
        new THREE.BoxGeometry(x1 - x0, h - 2 * ct + 0.006, d - 0.07),
        [edge, edge, plain, plain, edge, edge],
      );
      pages.position.x = (x0 + x1) / 2;
      pages.castShadow = true;
      pages.receiveShadow = true;
      book.add(pages);

      // raised gold bands across the spine
      for (const z of [-0.32, -0.16, 0.16, 0.32]) {
        addMesh(book, new RoundedBoxGeometry(0.02, h * 1.004, 0.032, 2, 0.008), goldMat, -w / 2 - 0.004, 0, z * d);
      }
      // gold edging on the front board
      const border = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w, d) * 0.8, Math.min(w, d) * 0.8), ornamentMat);
      border.rotation.x = -Math.PI / 2;
      border.position.set(sp / 2, h / 2 + 0.0012, 0);
      book.add(border);

      if (ribbon) {
        // bookmark ribbon: across the cover, then hanging over the front edge
        const along = new THREE.Mesh(new THREE.PlaneGeometry(0.07, d * 0.5), ribbonMat);
        along.rotation.x = -Math.PI / 2;
        along.position.set(w * 0.22, h / 2 + 0.003, d * 0.25);
        book.add(along);
        const hang = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.42), ribbonMat);
        hang.position.set(w * 0.22, h / 2 - 0.21, d / 2 + 0.004);
        hang.rotation.x = -0.06;
        hang.castShadow = true;
        book.add(hang);
      }
      return book;
    }

    // ── The stack (bottom → top): w, h, d, cover, page, y-rot ─────
    const defs = [
      [2.25, 0.23, 1.52, 0x7d3a1f, 0xeadcc0, 0.05],
      [2.05, 0.2, 1.4, 0x6e1d27, 0xf2e6cc, -0.11],
      [2.32, 0.25, 1.56, 0x2b1a10, 0xe8dcc8, 0.09],
      [1.92, 0.18, 1.3, 0x1d2c4a, 0xf4ead8, 0.17],
      [2.12, 0.21, 1.44, 0x143d33, 0xede0c4, -0.07],
    ] as const;
    const total = defs.reduce((s, d) => s + d[1], 0);

    const stack = new THREE.Group();
    scene.add(stack);
    const books: THREE.Group[] = [];
    let acc = -total / 2;
    defs.forEach(([w, h, d, cover, page, rot], i) => {
      const b = makeBook(w, h, d, cover, page, i === defs.length - 1);
      b.position.y = acc + h / 2;
      b.rotation.y = rot;
      acc += h;
      stack.add(b);
      books.push(b);
    });

    // ── Grounding: shadow catcher + soft contact blob ─────────────
    const floorY = -total / 2 - 0.002;
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.28 }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = floorY;
    catcher.receiveShadow = true;
    scene.add(catcher);
    const blobMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 3.4),
      new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false }),
    );
    blobMesh.rotation.x = -Math.PI / 2;
    blobMesh.position.y = floorY + 0.001;
    scene.add(blobMesh);

    // ── Inputs: scroll progress + pointer ─────────────────────────
    let progress = 0;
    const onScroll = () => {
      const rect = mount.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 as the element's top enters the viewport, 1 as its bottom leaves
      progress = Math.max(0, Math.min(1, (vh - rect.top) / (rect.height + vh)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      pointer.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      pointer.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    };
    if (!reduced) window.addEventListener("pointermove", onPointer, { passive: true });

    // Only render while on screen
    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(mount);

    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    // ── Render loop ───────────────────────────────────────────────
    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      if (!visible) return;
      const t = clock.getElapsedTime();
      const e = easeInOut(progress);

      stack.rotation.y = e * ((150 * Math.PI) / 180);
      // books fan out slightly as the stack turns
      books.forEach((b, i) => { b.rotation.y = defs[i][5] + e * (i - 2) * 0.11; });

      if (!reduced) {
        pointer.x += (pointer.tx - pointer.x) * 0.06;
        pointer.y += (pointer.ty - pointer.y) * 0.06;
        stack.position.y = Math.sin(t * 0.9) * 0.025;
        stack.rotation.x = pointer.y * 0.07;
        stack.rotation.z = -pointer.x * 0.04;
        blobMesh.scale.setScalar(1 - Math.sin(t * 0.9) * 0.015);
      }
      renderer.render(scene, camera);
    };
    animate();

    // ── Resize ────────────────────────────────────────────────────
    const ro = new ResizeObserver(() => {
      const { w, h } = size();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(mount);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      io.disconnect();
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((x) => x.dispose());
      });
      [pageEdge, grain, ornament, blob].forEach((t) => t.dispose());
      envRT.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full min-h-[280px]" />;
}

export default ScrollBook;
