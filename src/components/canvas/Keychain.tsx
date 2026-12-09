"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { keychain } from "@/content/profile";
import { stepSpring } from "@/lib/lanyard";
import { charmTarget, KEYCHAIN, KEYCHAIN_VIEW as TUNE } from "@/lib/keychain";

// Hero keychain from public/models/pbs-keychain.glb (scripts/export-keychain.py). The ring follows a drag (and a
// little the cursor, or the phone's tilt); every charm swings on its own spring from its jump ring, so the bunch fans
// out and settles. Hover: the charm leans toward the cursor, its neighbours give way, a callout names it. Tap: it
// swings forward and onTap(i) follows its link. Values in src/lib/keychain.ts. Nothing allocates in the frame loop.
// No collision solver (the brief's Rapier): springs keep the charms in their own lanes; the swing limit does the rest.

type Props = { onReady: () => void; onTap: (i: number) => void; callout: RefObject<HTMLElement | null> };

const MODEL = "/models/pbs-keychain.glb";
// model area (m) the canvas shows: ring top cropped, strap end whole; its aspect = the box in HeroKeychain (105/178)
const VIEW = { cx: 0.1, top: 1.1, bottom: -0.68, width: 1.05 };
// The canvas overhangs the HeroKeychain box to the left and right (share of its width) and below (share of its
// height), so a charm dragged or swung out of the box is not cut at its edge. The right one matters on screens wider
// than the page column, where the box ends inside the hero. The top needs none: the hero's top edge crops the ring.
const PAD = { left: 0.5, right: 0.4, bottom: 0.1 };
const RING = { reach: 0.35, push: 0.05, tilt: 0.07 }; // drag radius, cursor push and phone tilt (m)
const FORWARD = { k: 90, c: 7, kick: 5 }; // tap: the charm swings toward the viewer

// Look (PBS's hero brief): a product studio of light panels instead of flat ambient. White strips carve the
// highlights; black panels low in front and at the sides are what the gunmetal reflects, so it reads dark like the
// design. Panel: [colour, intensity, width, height, x, y, z] (m, around the keychain, each facing it).
const STUDIO = {
  walls: 0.9, // grey of everything the panels do not cover
  panels: [
    ["#ffffff", 4.5, 1.2, 7, -4, 3.5, 3], // strip, top left
    ["#ffffff", 4, 1, 7, 4.5, 3, 2], // strip, top right
    ["#ffffff", 3.5, 8, 0.6, 0, 4, 4], // strip along the front top edge (high, so it only rims the charms' tops)
    ["#050608", 1, 12, 8, 0, 0, 5], // negative fill in front (±38°): faces toward the viewer reflect dark, no grey veil
    ["#050608", 1, 6, 10, -6, -0.5, 1], // left
    ["#050608", 1, 6, 10, 6, -0.5, 1], // right
  ] as const,
};
// Materials by part name (glTF names from scripts/export-keychain.py). Colours are 3D material values, not UI tokens.
const RESIN = {
  transmission: 1, // the brief's 0.92 leaves 8% white diffuse: a lavender veil over the navy plate
  thickness: 0.06, // m: the shell is about 6 cm deep in model units (the brief's 0.4 turned it opaque)
  ior: 1.49,
  roughness: 0, // the brief's 0.06 picks a blurrier mip of the transmission buffer: the emblem went soft
  dispersion: 0,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
};
const PLATE_LIFT = 2.2;
// The shell stays clear and only tints by depth (attenuation): the colour comes from the plate inside, so its white
// emblem reads white through the resin. A tinted `color` multiplied the emblem down to dark blue.
const SHELLS: Record<string, { attenuationColor: string; attenuationDistance: number }> = {
  Charm_Blue_Shell: { attenuationColor: "#3b82f6", attenuationDistance: 0.15 }, // greener than #2563eb: no violet
};

export default function Keychain({ onReady, onTap, callout }: Props) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};
    const draco = new DRACOLoader().setDecoderPath("/draco/");

    new GLTFLoader()
      .setDRACOLoader(draco)
      .loadAsync(MODEL)
      .then((gltf) => {
        draco.dispose();
        if (disposed) return;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        // Neutral, not the brief's ACES: ACES turns the cobalt resin and clip violet; AgX greys them out
        renderer.toneMapping = THREE.NeutralToneMapping;
        renderer.toneMappingExposure = TUNE.exposure;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        // behind the hero text and taking no pointer events: drags are read on the window and raycast (as in Lanyard)
        renderer.domElement.style.pointerEvents = "none";
        renderer.domElement.setAttribute("aria-hidden", "true");
        el.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const pmrem = new THREE.PMREMGenerator(renderer);
        const studio = new THREE.Scene();
        studio.background = new THREE.Color().setScalar(STUDIO.walls);
        for (const [color, intensity, w, h, x, y, z] of STUDIO.panels) {
          const panel = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(color).multiplyScalar(intensity),
              side: THREE.DoubleSide,
            }),
          );
          panel.position.set(x, y, z);
          panel.lookAt(0, 0, 0);
          studio.add(panel);
        }
        const env = pmrem.fromScene(studio, 0.02).texture;
        studio.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          o.geometry.dispose();
          o.material.dispose();
        });
        scene.environment = env;
        scene.add(new THREE.AmbientLight(0xffffff, 0.06));
        const key = new THREE.DirectionalLight(0xffffff, 1.6); // soft key, top left front
        key.position.set(-2, 3, 4);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.bias = -0.0005;
        key.shadow.normalBias = 0.01;
        Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.5, far: 10 });
        scene.add(key);
        const camera = new THREE.PerspectiveCamera(TUNE.fov, 1, 0.1, 50);

        // stage: the framing from TUNE; rig inside it: the ring's drag offset
        const stage = new THREE.Group();
        const rig = gltf.scene;
        stage.add(rig);
        scene.add(stage);
        // v16 names every part (Hardware_*, Charm_<Charm>_<Part>) and keeps its materials glTF-native (flat colours,
        // textures, baked AO on the macropad case and strap clip); the surfaces glTF cannot carry are made here.
        const metal = new THREE.MeshStandardMaterial({
          color: "#50545c", // the brief's #1b1e24 reflects ~1% at metalness 1: black, not gunmetal
          metalness: 1,
          roughness: 0.2,
          envMapIntensity: 1.35,
        });
        rig.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          o.castShadow = o.receiveShadow = true;
          const m = o.material as THREE.MeshStandardMaterial;
          const n = o.name;
          if (n.startsWith("Hardware_")) {
            o.material = metal;
            // their shadows do not show in the hero (pixel diff), except the strap's D-ring on the Ctrl keycap
            o.castShadow = n === "Hardware_Strap";
          } else if (SHELLS[n]) {
            // real refraction: the emblem plate inside stays sharp behind clear tinted resin
            o.material = new THREE.MeshPhysicalMaterial({ ...RESIN, ...SHELLS[n] });
            o.castShadow = false;
          } else if (n === "Charm_Blue_Base") {
            m.color.setScalar(PLATE_LIFT); // navy plate, grey emblem in the texture: lifted so it reads cobalt and white
          } else if (n === "Charm_Photo_Image") {
            // the portrait is shown as printed: lit, but not tone mapped, so it never turns milky
            Object.assign(m, { roughness: 0.25, metalness: 0, toneMapped: false });
            if (m.map) m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          } else if (n === "Charm_Photo_AcrylicBorder") {
            o.material = new THREE.MeshPhysicalMaterial({
              color: m.color,
              opacity: m.opacity,
              transparent: true,
              roughness: 0.04,
              clearcoat: 1,
              ior: 1.5,
            });
          } else if (n === "Charm_Photo_GlassFront") {
            // a sheet that only catches the studio's sheen; transmission here would blur the photo behind it
            o.material = new THREE.MeshPhysicalMaterial({
              transparent: true,
              opacity: 0.06,
              roughness: 0.03,
              clearcoat: 1,
              depthWrite: false,
            });
            o.castShadow = false;
          } else if (n === "Charm_Strap_Body")
            Object.assign(m, { roughness: 0.75, metalness: 0, envMapIntensity: 0.45 });
          else if (n === "Charm_Strap_Clip" || n === "Charm_Macropad_KeyCtrl")
            Object.assign(m, { roughness: 0.45, envMapIntensity: 0.6 });
        });

        const charms = keychain.charms.map(({ node }, i) => {
          const pivot = rig.getObjectByName(`Charm_${node}_Pivot`)!;
          pivot.traverse((o) => (o.userData.charm = i));
          const centre = new THREE.Box3().setFromObject(pivot).getCenter(new THREE.Vector3());
          const length = Math.max(0.15, centre.distanceTo(pivot.getWorldPosition(new THREE.Vector3())));
          return {
            pivot,
            base: pivot.rotation.clone(),
            local: pivot.worldToLocal(centre.clone()), // charm centre in pivot space, for the callout and hover side
            length,
            swing: { x: 0, v: 0 },
            fwd: { x: 0, v: 0 },
            phase: i * 1.7,
            k: KEYCHAIN.k * (1 + (i % 2 ? -0.12 : 0.1)), // a little apart, so the bunch fans out instead of moving as one
          };
        });

        // pointer
        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
        const hit = new THREE.Vector3();
        const grab = new THREE.Vector3();
        const ringTarget = new THREE.Vector2();
        const tilt = { x: 0 };
        const root = document.documentElement;
        let hover = -1,
          side = 1,
          inside = false,
          down: { x: number; y: number; t: number; i: number } | null = null,
          dragging = false;
        const pick = (clientX: number, clientY: number) => {
          const r = renderer.domElement.getBoundingClientRect();
          inside = clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
          if (!inside) return -2;
          ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
          raycaster.setFromCamera(ndc, camera);
          raycaster.ray.intersectPlane(plane, hit);
          stage.worldToLocal(hit); // drags and the cursor push work in the keychain's own space
          const o = raycaster.intersectObject(rig, true)[0]?.object;
          return o ? (o.userData.charm ?? -1) : -2; // -1 = the ring, -2 = nothing
        };
        // hero text and controls sit in front: they keep the pointer
        const overText = (t: EventTarget | null) => t instanceof Element && !!t.closest("a, button, h1, nav");
        const onDown = (e: PointerEvent) => {
          if (overText(e.target)) return;
          const i = pick(e.clientX, e.clientY);
          if (i === -2) return;
          e.preventDefault();
          down = { x: e.clientX, y: e.clientY, t: performance.now(), i };
          grab.copy(hit).sub(rig.position);
          askTilt();
        };
        const onMove = (e: PointerEvent) => {
          const i = pick(e.clientX, e.clientY);
          if (down && !dragging && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) dragging = true;
          if (dragging) {
            ringTarget.set(hit.x - grab.x, hit.y - grab.y).clampLength(0, RING.reach);
            root.style.cursor = "grabbing";
            return;
          }
          const over = !overText(e.target) && e.pointerType === "mouse";
          hover = over && i >= 0 ? i : -1;
          root.style.cursor = over && i !== -2 ? "grab" : "";
          if (inside && e.pointerType === "mouse")
            ringTarget.set(hit.x - VIEW.cx, hit.y - 0.3).multiplyScalar(RING.push);
          else ringTarget.set(0, 0);
        };
        const onUp = (e: PointerEvent) => {
          if (!down) return;
          // pointercancel = the browser took the touch for a vertical scroll: not a tap
          const tap = e.type === "pointerup" && !dragging && performance.now() - down.t < 500 && down.i >= 0;
          if (tap) {
            charms[down.i].fwd.v += FORWARD.kick;
            onTap(down.i);
          }
          down = null;
          dragging = false;
          ringTarget.set(0, 0);
          root.style.cursor = e.pointerType === "mouse" && hover >= 0 ? "grab" : "";
        };
        const onLeave = () => {
          hover = -1;
          if (!dragging) ringTarget.set(0, 0);
        };
        // phone tilt nudges the ring; iOS asks for permission, which needs a tap, so it is asked on the first grab
        const onOrient = (e: DeviceOrientationEvent) => (tilt.x = THREE.MathUtils.clamp((e.gamma ?? 0) / 40, -1, 1));
        let asked = false;
        const askTilt = () => {
          const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
          if (asked || !D.requestPermission) return;
          asked = true;
          D.requestPermission().catch(() => {});
        };
        addEventListener("pointerdown", onDown);
        addEventListener("pointermove", onMove, { passive: true });
        addEventListener("pointerup", onUp);
        addEventListener("pointercancel", onUp);
        document.addEventListener("pointerleave", onLeave);
        addEventListener("deviceorientation", onOrient);

        const resize = () => {
          const w = el.clientWidth,
            h = el.clientHeight;
          renderer.setSize(w, h, false);
          renderer.domElement.style.width = "100%";
          renderer.domElement.style.height = "100%";
          // fit the model area to the box; on a narrow box fit its width and keep the ring at the top
          const bw = w / (1 + PAD.left + PAD.right),
            bh = h / (1 + PAD.bottom);
          camera.fov = TUNE.fov;
          camera.aspect = bw / bh;
          const t = Math.tan(THREE.MathUtils.degToRad(TUNE.fov / 2));
          const d = Math.max((VIEW.top - VIEW.bottom) / 2 / t, VIEW.width / 2 / (t * camera.aspect));
          camera.position.set(VIEW.cx, VIEW.top - d * t, d);
          // the canvas is that view plus the overhangs: the box sits at its top, framed exactly as fitted
          camera.setViewOffset(bw, bh, -bw * PAD.left, 0, w, h);
          camera.updateProjectionMatrix();
          stage.scale.setScalar(TUNE.scale);
          stage.position.set(TUNE.posX, TUNE.posY, 0);
          stage.rotation.y = TUNE.rotY;
          renderer.toneMappingExposure = TUNE.exposure;
          rev = TUNE.rev;
        };
        let rev = TUNE.rev;
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(el);

        const rx = { x: 0, v: 0 },
          ry = { x: 0, v: 0 };
        const p = new THREE.Vector3(),
          q = new THREE.Vector3();
        let raf = 0,
          visible = true,
          prev = performance.now(),
          time = 0,
          shown = -1;
        const tick = (now: number) => {
          if (rev !== TUNE.rev) resize(); // the dev tuner moved something
          const dt = Math.min(0.033, (now - prev) / 1000);
          prev = now;
          time += dt;
          const vx = rx.v;
          const tx = ringTarget.x + (dragging ? 0 : tilt.x * RING.tilt);
          stepSpring(rx, tx, dt, KEYCHAIN.k, KEYCHAIN.c);
          stepSpring(ry, ringTarget.y, dt, KEYCHAIN.k, KEYCHAIN.c);
          const ax = (rx.v - vx) / dt; // the ring's push: a charm lags behind it like a pendulum
          rig.position.set(rx.x, ry.x, 0);

          for (let i = 0; i < charms.length; i++) {
            const c = charms[i];
            c.swing.v -= (ax / c.length) * dt;
            stepSpring(c.swing, charmTarget(i, time, c.phase, hover, side), dt, c.k, KEYCHAIN.c);
            c.swing.x = THREE.MathUtils.clamp(c.swing.x, -KEYCHAIN.limit, KEYCHAIN.limit);
            stepSpring(c.fwd, 0, dt, FORWARD.k, FORWARD.c);
            c.pivot.rotation.set(c.base.x + c.fwd.x, c.base.y, c.base.z + c.swing.x);
          }

          // hover: which side of the charm the cursor is on, and its callout next to it (desktop only)
          const box = callout.current;
          if (hover >= 0) {
            p.copy(charms[hover].local);
            charms[hover].pivot.localToWorld(p);
            side = hit.x >= stage.worldToLocal(q.copy(p)).x ? 1 : -1; // hit is in stage space
            p.project(camera);
            if (box) {
              if (shown !== hover) box.textContent = `${keychain.charms[hover].label} →`;
              const x = ((p.x + 1) / 2 - PAD.left / (1 + PAD.left + PAD.right)) * el.clientWidth; // box coordinates
              box.style.transform = `translate(${x}px, ${((1 - p.y) / 2) * el.clientHeight}px)`;
              box.style.opacity = "1";
            }
          } else if (box && shown !== -1) box.style.opacity = "0";
          shown = hover;

          renderer.render(scene, camera);
          raf = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
        };
        const start = () => {
          if (raf) return;
          prev = performance.now();
          raf = requestAnimationFrame(tick);
        };
        // The hero stays stuck under About (globals.css [data-stack]) and IntersectionObserver ignores what covers it:
        // the keychain also stops once the next element (<main>) reaches the top edge (the root shrunk to that line).
        let seen = false,
          covered = false;
        const update = () => {
          visible = seen && !covered;
          if (visible) start();
        };
        const io = new IntersectionObserver(([e]) => {
          seen = e.isIntersecting;
          update();
        });
        const cover = new IntersectionObserver(
          ([e]) => {
            covered = e.isIntersecting;
            update();
          },
          { rootMargin: "0px 0px -100% 0px" },
        );
        const next = el.closest("[data-stack]")?.nextElementSibling;
        const onVisibility = () => !document.hidden && visible && start();
        // shaders compile in parallel (KHR_parallel_shader_compile) before the first frame; compiled in the first
        // render they block a phone's main thread for a second or more
        renderer.compileAsync(scene, camera).then(() => {
          if (disposed) return;
          io.observe(el);
          if (next) cover.observe(next);
          document.addEventListener("visibilitychange", onVisibility);
          start();
          onReady();
        });

        cleanup = () => {
          cancelAnimationFrame(raf);
          io.disconnect();
          cover.disconnect();
          ro.disconnect();
          document.removeEventListener("visibilitychange", onVisibility);
          removeEventListener("pointerdown", onDown);
          removeEventListener("pointermove", onMove);
          removeEventListener("pointerup", onUp);
          removeEventListener("pointercancel", onUp);
          document.removeEventListener("pointerleave", onLeave);
          removeEventListener("deviceorientation", onOrient);
          root.style.cursor = "";
          rig.traverse((o) => {
            if (!(o instanceof THREE.Mesh)) return;
            o.geometry.dispose();
            for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) {
              for (const t of [m.map, m.aoMap, m.normalMap, m.roughnessMap, m.metalnessMap]) t?.dispose();
              m.dispose();
            }
          });
          env.dispose();
          pmrem.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      });

    return () => {
      disposed = true;
      cleanup();
    };
  }, [onReady, onTap, callout]);

  return (
    <div
      ref={host}
      // phones: a vertical swipe always scrolls the page (handled by the browser, no JS wait); sideways drags and taps
      // reach the keychain
      className="absolute top-0 touch-pan-y touch-pinch-zoom"
      style={{ left: `-${PAD.left * 100}%`, right: `-${PAD.right * 100}%`, bottom: `-${PAD.bottom * 100}%` }}
    />
  );
}
