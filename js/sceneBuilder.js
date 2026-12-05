import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();

function createFactoryFloorTexture(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280; // 40m x 25m
  const ctx = canvas.getContext('2d');

  // Piso epóxi cinza claro industrial
  ctx.fillStyle = '#526071';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Micro-textura de concreto polido
  for (let i = 0; i < 26000; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(x, y, 3, 3);
  }

  const pxX = canvas.width / 40;
  const pxZ = canvas.height / 25;
  const wx = (x) => (x + 20) * pxX;
  const wz = (z) => (z + 12.5) * pxZ;

  // Juntas de dilatação (2,5m)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = 2;
  for (let m = 0; m <= 40; m += 2.5) {
    ctx.beginPath(); ctx.moveTo(m * pxX, 0); ctx.lineTo(m * pxX, canvas.height); ctx.stroke();
  }
  for (let m = 0; m <= 25; m += 2.5) {
    ctx.beginPath(); ctx.moveTo(0, m * pxZ); ctx.lineTo(canvas.width, m * pxZ); ctx.stroke();
  }

  // Corredor Principal (faixa cinza grafite + bordas amarelas NR-26)
  ctx.fillStyle = '#3b4756';
  ctx.fillRect(wx(-19.6), wz(-5.2), 39.2 * pxX, 4.1 * pxZ);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 9;
  ctx.strokeRect(wx(-19.6), wz(-5.2), 39.2 * pxX, 4.1 * pxZ);

  // Corredor Sul (passagem traseira + rota Milk Run)
  ctx.fillStyle = '#3b4756';
  ctx.fillRect(wx(-19.6), wz(8.9), 39.2 * pxX, 3.0 * pxZ);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 7;
  ctx.strokeRect(wx(-19.6), wz(8.9), 39.2 * pxX, 3.0 * pxZ);

  const drawZone = (x1, z1, w, h, fill, border, title, fontSize = 24) => {
    ctx.fillStyle = fill;
    ctx.fillRect(wx(x1), wz(z1), w * pxX, h * pxZ);
    ctx.strokeStyle = border;
    ctx.lineWidth = 5;
    ctx.strokeRect(wx(x1), wz(z1), w * pxX, h * pxZ);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.font = `bold ${fontSize}px Segoe UI, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(title, wx(x1 + w / 2), wz(z1 + h / 2) + 8);
  };

  // Setores superiores
  drawZone(-19.8, -12.3, 11.6, 6.6, 'rgba(14, 165, 233, 0.14)', '#38bdf8', 'VESTIÁRIO (EPIs B1)', 26);
  drawZone(-7.8, -12.3, 13.6, 6.6, 'rgba(99, 102, 241, 0.12)', '#818cf8', 'RECEBIMENTO & METROLOGIA (B2)', 24);
  drawZone(6.2, -12.3, 13.6, 6.6, 'rgba(34, 197, 94, 0.10)', '#4ade80', 'ALMOXARIFADO & SUPERMERCADO (B4)', 22);

  // Linhas A, B e C
  drawZone(-15.5, -0.8, 8.0, 9.2, 'rgba(245, 158, 11, 0.08)', '#f59e0b', 'LINHA A', 28);
  drawZone(-4.0, -0.8, 8.0, 9.2, 'rgba(245, 158, 11, 0.08)', '#f59e0b', 'LINHA B (SMED)', 26);
  drawZone(7.5, -0.8, 8.0, 9.2, 'rgba(245, 158, 11, 0.08)', '#f59e0b', 'LINHA C', 28);

  // Zona Vermelha NR-23 do Hidrante Parede Oeste
  ctx.fillStyle = 'rgba(220, 38, 38, 0.65)';
  ctx.fillRect(wx(-19.8), wz(1.2), 2.2 * pxX, 2.6 * pxZ);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 6;
  ctx.strokeRect(wx(-19.8), wz(1.2), 2.2 * pxX, 2.6 * pxZ);

  // Textos de corredor
  ctx.fillStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.font = 'bold 24px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CORREDOR PRINCIPAL — PASSAGEM LIVRE (5S / NR-23 / MILK RUN)', wx(0), wz(-3.1));
  ctx.fillText('CORREDOR SUL — ACESSO TRASEIRO / TERMINAL SUPERVISÃO / ANDON / RESÍDUOS', wx(0), wz(10.5));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function createHazardTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#111827';
  for (let i = -256; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0); ctx.lineTo(i + 32, 0);
    ctx.lineTo(i - 224, 256); ctx.lineTo(i - 256, 256);
    ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeltTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#334155';
  for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 7);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBoardTexture(updated = false) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  if (!updated) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 28px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GESTÃO À VISTA — DESATUALIZADO', 256, 110);
    ctx.fillStyle = '#ef4444';
    ctx.font = '22px Segoe UI, sans-serif';
    ctx.fillText('FOLHA DE VERIFICAÇÃO AUSENTE', 256, 160);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 26px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GESTÃO À VISTA — NORTEMETAIS (OK)', 256, 52);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(40, 85, 190, 125);
    ctx.fillStyle = '#052e16';
    ctx.font = 'bold 24px Segoe UI, sans-serif';
    ctx.fillText('5S ATIVO', 135, 145);
    ctx.font = '18px Segoe UI, sans-serif';
    ctx.fillText('Meta ≥ 30%', 135, 180);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(255, 85, 220, 125);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '18px Segoe UI, sans-serif';
    ctx.fillText('Folha Verificação: OK', 365, 130);
    ctx.fillText('Turno 1 → 2 Padrão', 365, 168);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWarehouse(scene, renderer, addCollider) {
  const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x334155, 0.85);
  scene.add(hemi);

  const mainLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
  mainLight.position.set(14, 24, 12);
  mainLight.castShadow = true;
  mainLight.shadow.mapSize.set(2048, 2048);
  mainLight.shadow.camera.left = -24;
  mainLight.shadow.camera.right = 24;
  mainLight.shadow.camera.top = 18;
  mainLight.shadow.camera.bottom = -18;
  mainLight.shadow.bias = -0.0005;
  scene.add(mainLight);

  // Piso epóxi 40m x 25m
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFactoryFloorTexture(renderer),
    roughness: 0.4,
    metalness: 0.14
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 25), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'Piso_Fabrica';
  scene.add(floor);

  // Paredes perimetrais + rodapé cinza escuro
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.72, metalness: 0.12 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.25 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.7 });

  const makeWall = (w, h, d, x, y, z, hide2D = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    m.castShadow = true;
    m.userData.hideIn2D = hide2D;
    scene.add(m);
  };

  makeWall(40, 7.4, 0.35, 0, 3.7, -12.5);
  makeWall(40, 7.4, 0.35, 0, 3.7, 12.5, true);
  makeWall(0.35, 7.4, 25, -20, 3.7, 0);
  makeWall(0.35, 7.4, 25, 20, 3.7, 0);

  // Rodapé metálico interno
  const addDado = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.5, d), dadoMat);
    m.position.set(x, 0.75, z);
    scene.add(m);
  };
  addDado(39.6, 0.12, 0, -12.28);
  addDado(0.12, 24.6, -19.78, 0);
  addDado(0.12, 24.6, 19.78, 0);

  // Pilares metálicos, treliças e luminárias High-Bay LED
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef9c3, emissiveIntensity: 1.9 });
  for (let x = -16; x <= 16; x += 8) {
    for (const z of [-12.1, 12.1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.4, 0.45), pillarMat);
      p.position.set(x, 3.7, z);
      p.castShadow = true;
      scene.add(p);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 24.4), pillarMat);
    beam.position.set(x, 7.1, 0);
    beam.userData.hideIn2D = true;
    scene.add(beam);

    for (const z of [-8.5, -1, 6.5]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.55), lampMat);
      lamp.position.set(x, 6.85, z);
      lamp.userData.hideIn2D = true;
      scene.add(lamp);
    }
  }

  // Divisórias industriais dos setores superiores (z = -5.5)
  const partMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5, metalness: 0.35 });
  const buildPart = (x, z, w, d) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 3.1, d), partMat);
    wall.position.set(x, 1.55, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    scene.add(wall);
    addCollider('Divisoria', x, z, w, d);
  };

  buildPart(-8.0, -9.0, 0.25, 7.0);
  buildPart(6.0, -9.0, 0.25, 7.0);
  buildPart(-17.85, -5.5, 4.3, 0.25);
  buildPart(-10.15, -5.5, 4.3, 0.25);
  buildPart(-5.35, -5.5, 5.3, 0.25);
  buildPart(3.35, -5.5, 5.3, 0.25);
  buildPart(8.65, -5.5, 5.3, 0.25);
  buildPart(17.35, -5.5, 5.3, 0.25);

  // Armários azuis do Vestiário (Trigger_Vestiario)
  const lockerMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.55 });
  for (let i = 0; i < 3; i++) {
    const locker = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 1.1), lockerMat);
    locker.position.set(-19.2, 1.05, -10.8 + i * 1.25);
    locker.castShadow = true;
    locker.receiveShadow = true;
    scene.add(locker);
  }
  addCollider('Armarios_Vestiario', -19.2, -9.55, 1.05, 3.8);

  // Totem do Painel de Turno / Paradas (Trigger_QuadroTurno)
  const kioskMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.8 });
  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.65, 0.45), kioskMat);
  kiosk.position.set(-9.5, 0.825, -5.15);
  kiosk.castShadow = true;
  scene.add(kiosk);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.48, 0.04), screenMat);
  screen.position.set(-9.5, 1.32, -4.91);
  scene.add(screen);
  addCollider('Totem_Turno', -9.5, -5.15, 0.95, 0.5);
}

export function buildGate(scene, cfg, addCollider, gatesMap) {
  const group = new THREE.Group();
  group.name = cfg.id;
  group.position.set(cfg.x, 0, cfg.z);

  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardTexture(),
    roughness: 0.45,
    metalness: 0.35
  });

  const panel = new THREE.Mesh(new THREE.BoxGeometry(cfg.largura, 2.45, 0.16), hazardMat);
  panel.position.y = 1.225;
  panel.castShadow = true;
  group.add(panel);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: cfg.bloqueado ? 0xef4444 : 0x22c55e,
    emissive: cfg.bloqueado ? 0xef4444 : 0x22c55e,
    emissiveIntensity: 1.7
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), beaconMat);
  beacon.position.set(0, 2.65, 0);
  group.add(beacon);

  scene.add(group);
  const collider = addCollider(cfg.id, cfg.x, cfg.z, cfg.largura, 0.35, cfg.bloqueado);

  gatesMap[cfg.id] = {
    cfg,
    group,
    panel,
    beaconMat,
    collider,
    closedX: 0,
    openX: cfg.largura - 0.15,
    isOpen: !cfg.bloqueado
  };
}

export function buildConveyorLine(scene, cfg, addCollider, animRegistry) {
  const group = new THREE.Group();
  group.name = cfg.id;
  group.position.set(cfg.x, 0, cfg.z);

  let andonMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.8 });

  if (cfg.glbUrl) {
    gltfLoader.load(cfg.glbUrl, (gltf) => {
      gltf.scene.traverse((n) => {
        if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; }
      });
      group.add(gltf.scene);
    });
  } else {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.82 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
    const benchTop = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.45, metalness: 0.35 });
    const beltTex = createBeltTexture();
    const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.78, metalness: 0.08 });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, cfg.comprimento), steelMat);
    frame.position.y = 0.88;
    frame.castShadow = true; frame.receiveShadow = true;
    group.add(frame);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, cfg.comprimento - 0.16), beltMat);
    belt.position.y = 1.01;
    belt.receiveShadow = true;
    group.add(belt);

    for (let z = -cfg.comprimento / 2 + 0.6; z <= cfg.comprimento / 2 - 0.5; z += 2.4) {
      for (const x of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), darkMetal);
        leg.position.set(x, 0.425, z);
        leg.castShadow = true;
        group.add(leg);
      }
    }

    // Bancada lateral de montagem integrada
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 2.2), benchTop);
    bench.position.set(1.18, 0.92, 0.5);
    bench.castShadow = true;
    group.add(bench);
    for (const dz of [-0.9, 0.9]) {
      const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), darkMetal);
      bLeg.position.set(1.45, 0.45, 0.5 + dz);
      group.add(bLeg);
    }

    // Gabinete IHM + Torre Andon (reage às paradas da linha!)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.48, 0.44), steelMat);
    cab.position.set(1.1, 0.74, -cfg.comprimento / 2 + 0.55);
    cab.castShadow = true;
    group.add(cab);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 12), darkMetal);
    pole.position.set(1.1, 2.1, -cfg.comprimento / 2 + 0.55);
    group.add(pole);

    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.28, 14), andonMat);
    lamp.position.set(1.1, 2.85, -cfg.comprimento / 2 + 0.55);
    group.add(lamp);

    // Conjuntos eletromecânicos circulando na esteira
    const partMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.82 });
    const parts = [];
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), partMat);
      box.position.set(0, 1.16, -cfg.comprimento / 2 + 1.0 + i * 2.0);
      box.castShadow = true;
      group.add(box);
      parts.push(box);
    }

    animRegistry.lines[cfg.id] = {
      beltTex,
      parts,
      minZ: -cfg.comprimento / 2 + 0.55,
      maxZ: cfg.comprimento / 2 - 0.55,
      andonMat,
      status: 'normal' // 'normal' | 'alerta' | 'parada'
    };
  }

  scene.add(group);
  addCollider(cfg.id, cfg.x + 0.2, cfg.z, cfg.largura, cfg.comprimento);
}

export function buildObstacle(scene, cfg, addCollider) {
  const group = new THREE.Group();
  group.name = cfg.id;
  group.position.set(cfg.x, 0, cfg.z);

  const problemGroup = new THREE.Group();
  const fixedGroup = new THREE.Group();
  fixedGroup.visible = false;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85 });
  const cartonMat = new THREE.MeshStandardMaterial({ color: 0xc2935b, roughness: 0.9 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.4 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.78 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.45 });

  // Marcador flutuante de inspeção 5S (esfera âmbar pulsante até ser corrigido)
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.5
  });
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), markerMat);
  marker.position.set(0, 2.05, 0);
  group.add(marker);

  if (cfg.tipoVisual === 'hidrante') {
    // Abrigo vermelho permanece fixo na parede
    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.78), redMat);
    cab.position.set(-0.92, 1.4, 0);
    cab.castShadow = true;
    group.add(cab);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 10), redMat);
    pipe.position.set(-0.95, 3.8, -0.2);
    group.add(pipe);

    // Problema: palete + 3 caixas
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.15, 1.3), woodMat);
    pallet.position.set(0.1, 0.075, 0);
    pallet.castShadow = true;
    problemGroup.add(pallet);
    [[0.1, 0.42, -0.28], [0.1, 0.42, 0.3], [0.1, 0.96, 0.0]].forEach(([x, y, z]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 0.54), cartonMat);
      b.position.set(x, y, z); b.castShadow = true;
      problemGroup.add(b);
    });
  } else if (cfg.tipoVisual === 'caixas_corredor') {
    [[-0.35, 0.28, -0.2], [0.32, 0.28, 0.15], [0.0, 0.82, -0.05], [-0.4, 0.26, 0.38]].forEach(([x, y, z]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.52), cartonMat);
      b.position.set(x, y, z); b.rotation.y = x * 0.5; b.castShadow = true;
      problemGroup.add(b);
    });
  } else if (cfg.tipoVisual === 'oleo_piso') {
    const oilMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.08, metalness: 0.85 });
    const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.02, 20), oilMat);
    puddle.position.y = 0.02;
    puddle.scale.set(1.2, 1, 0.85);
    problemGroup.add(puddle);

    // Corrigido: cone sinalizador amarelo + manta limpa
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 12), coneMat);
    cone.position.y = 0.325;
    fixedGroup.add(cone);
  } else if (cfg.tipoVisual === 'descarte_irregular') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.92, 16), steelMat);
    drum.position.y = 0.46; drum.castShadow = true;
    problemGroup.add(drum);
    const scrap1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, 0.35), cartonMat);
    scrap1.position.set(0.08, 1.0, 0); scrap1.rotation.z = 0.35;
    problemGroup.add(scrap1);
    const scrap2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.28), redMat);
    scrap2.position.set(-0.35, 0.14, 0.35);
    problemGroup.add(scrap2);

    // Corrigido: 3 mini-coletores segregados (Azul/Vermelho/Amarelo)
    [[ -0.45, 0x2563eb ], [ 0, 0xdc2626 ], [ 0.45, 0xeab308 ]].forEach(([dx, col]) => {
      const bin = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.72, 0.36),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
      );
      bin.position.set(dx, 0.36, 0); bin.castShadow = true;
      fixedGroup.add(bin);
    });
  } else if (cfg.tipoVisual === 'carrinho_travado') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.78), blueMat);
    deck.position.y = 0.32; deck.rotation.z = 0.08; deck.castShadow = true;
    problemGroup.add(deck);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.76), steelMat);
    handle.position.set(-0.62, 0.75, 0);
    problemGroup.add(handle);
    const load = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.52, 0.56), cartonMat);
    load.position.set(0.1, 0.64, 0); load.rotation.z = 0.08;
    problemGroup.add(load);
  } else if (cfg.tipoVisual === 'ferramenta_solta') {
    const table = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.8), steelMat);
    table.position.y = 0.45; table.castShadow = true;
    group.add(table);
    for (let i = 0; i < 6; i++) {
      const tool = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.07),
        new THREE.MeshStandardMaterial({ color: i % 2 ? 0xe2e8f0 : 0xef4444, metalness: 0.8, roughness: 0.25 }));
      tool.position.set((i % 3 - 1) * 0.22, 0.93, -0.55 + i * 0.22);
      tool.rotation.y = i * 0.7;
      problemGroup.add(tool);
    }
    // Corrigido: bandeja organizadora 5S
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.2), blueMat);
    tray.position.y = 0.94;
    fixedGroup.add(tray);
  } else if (cfg.tipoVisual === 'fio_exposto') {
    const wireMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.6, 10), wireMat);
    wire.rotation.z = Math.PI / 2;
    wire.position.set(0, 0.04, 0);
    problemGroup.add(wire);

    // Corrigido: passa-cabos amarelo/preto
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.09, 0.34),
      new THREE.MeshStandardMaterial({ map: createHazardTexture(), roughness: 0.6 }));
    ramp.position.set(0, 0.045, 0);
    fixedGroup.add(ramp);
  } else if (cfg.tipoVisual === 'quadro_gestao') {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.08),
      new THREE.MeshStandardMaterial({ map: createBoardTexture(false), roughness: 0.4 }));
    stand.position.set(0, 1.55, 0);
    problemGroup.add(stand);

    const standOk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.08),
      new THREE.MeshStandardMaterial({ map: createBoardTexture(true), roughness: 0.35 }));
    standOk.position.set(0, 1.55, 0);
    fixedGroup.add(standOk);

    for (const dx of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 0.08), steelMat);
      leg.position.set(dx, 1.05, 0);
      group.add(leg);
    }
  }

  group.add(problemGroup, fixedGroup);
  scene.add(group);

  const hasSolidBlock = !['oleo_piso', 'fio_exposto', 'quadro_gestao'].includes(cfg.tipoVisual);
  const collider = addCollider(cfg.id, cfg.x, cfg.z, cfg.colLargura, cfg.colProfundidade, hasSolidBlock);

  return { cfg, group, problemGroup, fixedGroup, marker, markerMat, collider };
}

export function buildAvatar(scene, cfg) {
  const root = new THREE.Group();
  root.name = cfg.id;
  root.position.set(cfg.spawn.x, 0, cfg.spawn.z);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca574, roughness: 0.65 });
  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xbef264, emissive: 0x3f6212, emissiveIntensity: 0.35, roughness: 0.4 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x94a3b8, emissiveIntensity: 0.4, roughness: 0.25 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.12 });

  const visual = new THREE.Group();
  visual.name = 'Avatar_Visual';

  const makeLeg = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.85, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.72, 12), pantsMat);
    leg.position.y = -0.36; leg.castShadow = true;
    pivot.add(leg);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.085, 0.06, 12), stripeMat);
    stripe.position.y = -0.58;
    pivot.add(stripe);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.28), bootMat);
    boot.position.set(0, -0.78, 0.05); boot.castShadow = true;
    pivot.add(boot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  visual.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.26), uniformMat);
  torso.position.y = 1.15; torso.castShadow = true;
  visual.add(torso);

  // Grupo EPIs NR-6 (Colete + Capacete + Protetor Auricular)
  const epiGroup = new THREE.Group();
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.50, 0.28), vestMat);
  vest.position.y = 1.15;
  epiGroup.add(vest);
  const refl = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.07, 0.29), stripeMat);
  refl.position.y = 1.04;
  epiGroup.add(refl);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), helmetMat);
  helmet.position.y = 1.67;
  epiGroup.add(helmet);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.03, 16), helmetMat);
  brim.position.set(0, 1.66, 0.04);
  epiGroup.add(brim);
  const earMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  for (const ex of [-0.165, 0.165]) {
    const muff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), earMat);
    muff.rotation.z = Math.PI / 2;
    muff.position.set(ex, 1.60, 0);
    epiGroup.add(muff);
  }
  epiGroup.visible = false;
  visual.add(epiGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 16), skinMat);
  head.position.y = 1.62; head.castShadow = true;
  visual.add(head);

  const makeArm = (x) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.38, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.56, 10), uniformMat);
    arm.position.y = -0.27; arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat);
    hand.position.y = -0.57;
    pivot.add(hand);
    return pivot;
  };
  const leftArm = makeArm(-0.31);
  const rightArm = makeArm(0.31);
  visual.add(leftArm, rightArm);

  root.add(visual);
  scene.add(root);

  return { root, visual, leftLeg, rightLeg, leftArm, rightArm, epiGroup, walkCycle: 0 };
}
