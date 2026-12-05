import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createInitialSession, loadFromLocalStorage, saveToLocalStorage,
  evaluateCriteria, triggerDownload
} from './dataEngine.js';
import {
  buildWarehouse, buildGate, buildConveyorLine, buildObstacle, buildAvatar
} from './sceneBuilder.js';
import { createIHMManager } from './ihmManager.js';

const state = {
  mode2D: false,
  uiOpen: false,
  timeScale: 1,
  telemetryTimer: 0,
  colliders: [],
  interactables: [],
  gates: {},
  obstaclesMap: {},
  animRegistry: { lines: {} },
  spaghettiPoints: [],
  activeEventBannerTimer: 0
};

let cenario = null;
let session = loadFromLocalStorage() || createInitialSession();
let avatarObj = null;
let activeInteractable = null;

// HUD DOM
const hudSquad = document.getElementById('hud-squad');
const hudRound = document.getElementById('hud-round');
const hudClock = document.getElementById('hud-clock');
const hudDistance = document.getElementById('hud-distance');
const hudEpi = document.getElementById('hud-epi');
const hudObs = document.getElementById('hud-obs');
const hudFps = document.getElementById('hud-fps');
const btnToggle2D = document.getElementById('btn-toggle-2d');
const btnTurno = document.getElementById('btn-turno');
const interactPrompt = document.getElementById('interact-prompt');
const interactLabel = document.getElementById('interact-label');
const eventToast = document.getElementById('event-toast');

// Renderer PBR
const container = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x16202e);
scene.fog = new THREE.Fog(0x16202e, 36, 72);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

const camera3D = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 130);
camera3D.name = 'Avatar_Camera';

function createOrthoCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  const viewH = 29;
  const viewW = viewH * aspect;
  const cam = new THREE.OrthographicCamera(-viewW / 2, viewW / 2, viewH / 2, -viewH / 2, 0.5, 80);
  cam.position.set(0, 35, 0);
  cam.up.set(0, 0, -1);
  cam.lookAt(0, 0, 0);
  return cam;
}
let camera2D = createOrthoCamera();

// Colisões AABB 2D
function addCollider(id, x, z, width, depth, active = true) {
  const col = { id, minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2, active };
  state.colliders.push(col);
  return col;
}

let epiWarnCooldown = 0;
function collidesAt(x, z, radius = 0.42) {
  if (x - radius < -19.6 || x + radius > 19.6 || z - radius < -12.1 || z + radius > 12.1) return true;
  for (const c of state.colliders) {
    if (!c.active) continue;
    if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
      // Registro de tentativa de violação NR-6 no Portao_Bloco1_EPI (Seção 5.1)
      if (c.id === 'Portao_Bloco1_EPI' && !session.epiEquipado && epiWarnCooldown <= 0) {
        epiWarnCooldown = 3.0;
        session.violacoesEPI++;
        evaluateCriteria(session, cenario);
        saveToLocalStorage(session);
        showToast('BLOQUEIO NR-6: Equipe os EPIs obrigatórios no Vestiário antes de entrar na fábrica! (Registrado em C1)', 'danger');
      }
      return true;
    }
  }
  return false;
}

function showToast(msg, type = 'warn') {
  eventToast.textContent = msg;
  eventToast.className = `toast-${type}`;
  eventToast.classList.remove('hidden');
  state.activeEventBannerTimer = 4.5;
}

// Diagrama Espaguete 3D/2D
const spaghettiGeo = new THREE.BufferGeometry();
const spaghettiMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, linewidth: 2 });
const spaghettiLine = new THREE.Line(spaghettiGeo, spaghettiMat);
scene.add(spaghettiLine);

function updateSpaghettiGeometry() {
  const pts = state.spaghettiPoints;
  const arr = new Float32Array(pts.length * 3);
  pts.forEach((p, i) => {
    arr[i * 3] = p.x;
    arr[i * 3 + 1] = 0.1;
    arr[i * 3 + 2] = p.z;
  });
  spaghettiGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  spaghettiGeo.computeBoundingSphere();
}

function exportSpaghettiPNG() {
  const prev2D = state.mode2D;
  if (!prev2D) set2DMode(true);
  renderer.render(scene, camera2D);

  const out = document.createElement('canvas');
  out.width = renderer.domElement.width;
  out.height = renderer.domElement.height;
  const ctx2d = out.getContext('2d');
  ctx2d.drawImage(renderer.domElement, 0, 0);

  // Carimbo técnico no topo do PNG
  ctx2d.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx2d.fillRect(16, 16, 620, 74);
  ctx2d.strokeStyle = '#22d3ee';
  ctx2d.lineWidth = 2;
  ctx2d.strokeRect(16, 16, 620, 74);
  ctx2d.fillStyle = '#f8fafc';
  ctx2d.font = 'bold 20px Segoe UI, sans-serif';
  ctx2d.fillText(`DIAGRAMA ESPAGUETE — NorteMetais SimLab 4.0`, 30, 46);
  const dist = session.rodadaAtual === 'Antes' ? session.distanciaAntesM : session.distanciaDepoisM;
  ctx2d.fillStyle = '#38bdf8';
  ctx2d.font = '15px Segoe UI, sans-serif';
  ctx2d.fillText(`Equipe: ${session.equipe} | Rodada: ${session.rodadaAtual} | Seed: ${cenario.meta.seed} | Distância: ${dist.toFixed(1).replace('.', ',')} m`, 30, 74);

  out.toBlob((blob) => {
    triggerDownload(blob, `NorteMetais_Espaguete_${session.equipe}_Bloco1_${session.rodadaAtual}.png`);
  }, 'image/png');

  if (!prev2D) set2DMode(false);
}

// Contexto compartilhado com IHM
const appContext = {
  state,
  get cenario() { return cenario; },
  get session() { return session; },
  syncUI,
  syncWorldFromSession,
  exportSpaghettiPNG,
  applyLoadedSession(loadedSession, integrityOk) {
    session = loadedSession;
    session.autenticado = true;
    saveToLocalStorage(session);
    syncWorldFromSession();
    showToast(
      integrityOk
        ? `Estado .simlab carregado com sucesso (${session.equipe}).`
        : `Estado .simlab carregado (${session.equipe}).`,
      'ok'
    );
  }
};

const ihm = createIHMManager(appContext);

function syncUI() {
  hudSquad.textContent = session.equipe;
  hudRound.textContent = `B1 · ${session.rodadaAtual.toUpperCase()}`;
  const dist = session.rodadaAtual === 'Antes' ? session.distanciaAntesM : session.distanciaDepoisM;
  hudDistance.textContent = `${(dist || 0).toFixed(1).replace('.', ',')} m`;
  hudEpi.textContent = session.epiEquipado ? 'CONFORME' : 'PENDENTE';
  hudEpi.className = session.epiEquipado ? 'value status-ok' : 'value status-warn';
  const insp = Object.values(session.obstaculosInspecionados).filter(Boolean).length;
  const fix = Object.values(session.obstaculosCorrigidos).filter(Boolean).length;
  hudObs.textContent = session.rodadaAtual === 'Antes' ? `${insp}/8 INSP.` : `${fix}/8 CORR.`;

  const remaining = Math.max(0, (cenario?.meta.duracaoTurnoSeg || 600) - Math.floor(session.tempoDecorridoSeg));
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');
  hudClock.textContent = `${mm}:${ss}`;
}

function syncWorldFromSession() {
  if (avatarObj) avatarObj.epiGroup.visible = !!session.epiEquipado;

  const g1 = state.gates['Portao_Bloco1_EPI'];
  if (g1) {
    const open = !!session.epiEquipado;
    g1.isOpen = open;
    g1.collider.active = !open;
    g1.beaconMat.color.setHex(open ? 0x22c55e : 0xef4444);
    g1.beaconMat.emissive.setHex(open ? 0x22c55e : 0xef4444);
  }

  Object.values(state.obstaclesMap).forEach((o) => {
    const fixed = !!session.obstaculosCorrigidos[o.cfg.id];
    const insp = !!session.obstaculosInspecionados[o.cfg.id];
    o.problemGroup.visible = !fixed;
    o.fixedGroup.visible = fixed;
    if (fixed) o.collider.active = false;
    o.marker.visible = !fixed;
    o.markerMat.color.setHex(insp ? 0x38bdf8 : 0xf59e0b);
    o.markerMat.emissive.setHex(insp ? 0x38bdf8 : 0xf59e0b);
  });

  state.spaghettiPoints = session.rodadaAtual === 'Antes'
    ? (session.spaghettiAntes.length ? session.spaghettiAntes : [{ x: avatarObj.root.position.x, z: avatarObj.root.position.z }])
    : (session.spaghettiDepois.length ? session.spaghettiDepois : [{ x: avatarObj.root.position.x, z: avatarObj.root.position.z }]);
  updateSpaghettiGeometry();
  syncUI();
}

// Controles
const keys = {};
let camYaw = Math.PI;
let camPitch = 0.40;
let camDist = 4.6;
let isDragging = false;
let prevMouse = { x: 0, y: 0 };

function set2DMode(flag) {
  state.mode2D = flag;
  btnToggle2D.classList.toggle('active', state.mode2D);
  btnToggle2D.textContent = state.mode2D ? 'Voltar para Visão 3D' : 'Modo 2D (Planta Baixa)';
  scene.traverse((obj) => {
    if (obj.userData.hideIn2D) obj.visible = !state.mode2D;
  });
}

btnToggle2D.addEventListener('click', () => set2DMode(!state.mode2D));
btnTurno.addEventListener('click', () => ihm.openTurnoPanel());

window.addEventListener('keydown', (e) => {
  // Atalho Painel Docente: Ctrl + Shift + P (Seção 5.2)
  if (e.ctrlKey && e.shiftKey && e.code === 'KeyP') {
    e.preventDefault();
    ihm.openTeacherPanel();
    return;
  }
  keys[e.code] = true;
  if (e.code === 'KeyM' && !state.uiOpen) set2DMode(!state.mode2D);
  if (e.code === 'Escape' && state.uiOpen) ihm.close();
  if (e.code === 'KeyE' && !state.uiOpen && activeInteractable) activeInteractable.onInteract();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

renderer.domElement.addEventListener('mousedown', (e) => {
  if (state.uiOpen || state.mode2D) return;
  isDragging = true;
  prevMouse = { x: e.clientX, y: e.clientY };
});
window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!isDragging || state.uiOpen || state.mode2D) return;
  camYaw -= (e.clientX - prevMouse.x) * 0.0065;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - prevMouse.y) * 0.005, 0.14, 1.15);
  prevMouse = { x: e.clientX, y: e.clientY };
});
renderer.domElement.addEventListener('wheel', (e) => {
  if (state.uiOpen || state.mode2D) return;
  camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.004, 2.5, 9.5);
});
window.addEventListener('resize', () => {
  camera3D.aspect = window.innerWidth / window.innerHeight;
  camera3D.updateProjectionMatrix();
  camera2D = createOrthoCamera();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Simulação determinística de eventos de parada durante o turno cronometrado
const firedEvents = new Set();
function updateShiftSimulation(dt) {
  if (session.rodadaStatus !== 'em_andamento') return;
  session.tempoDecorridoSeg += dt * state.timeScale;

  for (const ev of cenario.paradasAntes) {
    const key = `${session.rodadaAtual}_${ev.id}`;
    if (!firedEvents.has(key) && session.tempoDecorridoSeg >= ev.tempoDisparo) {
      firedEvents.add(key);
      // Na rodada Depois, se todas as ações da categoria já reduziram fortemente, exibe aviso atenuado
      const lineObj = state.animRegistry.lines[ev.linha];
      if (lineObj) {
        lineObj.status = ev.categoria === 'Setup_Lento' ? 'alerta' : 'parada';
        lineObj.andonMat.color.setHex(ev.categoria === 'Setup_Lento' ? 0xf59e0b : 0xef4444);
        lineObj.andonMat.emissive.setHex(ev.categoria === 'Setup_Lento' ? 0xf59e0b : 0xef4444);
        setTimeout(() => {
          lineObj.status = 'normal';
          lineObj.andonMat.color.setHex(0x22c55e);
          lineObj.andonMat.emissive.setHex(0x22c55e);
        }, 5500);
      }
      showToast(`[${ev.linha}] ${ev.categoria}: ${ev.descricao}`, ev.categoria === 'Setup_Lento' ? 'warn' : 'danger');
    }
  }

  if (session.tempoDecorridoSeg >= cenario.meta.duracaoTurnoSeg) {
    session.rodadaStatus = 'concluida';
    saveToLocalStorage(session);
    showToast(`Turno (${session.rodadaAtual}) concluído! Abra o Painel de Turno para exportar o CSV e .simlab.`, 'ok');
    ihm.openTurnoPanel();
  }
  syncUI();
}

// Bootstrap
async function init() {
  try {
    const resp = await fetch('cenario.json');
    if (!resp.ok) throw new Error('Falha ao ler cenario.json');
    cenario = await resp.json();
  } catch (err) {
    document.body.innerHTML = `
      <div style="max-width:600px;margin:80px auto;padding:28px;background:#1e293b;border:2px solid #f59e0b;border-radius:10px;color:#f8fafc;font-family:Segoe UI,sans-serif;">
        <h2 style="color:#fbbf24;">Execute via Servidor Local ou GitHub Pages</h2>
        <p style="margin-top:12px;line-height:1.6;">Navegadores bloqueiam o carregamento de módulos 3D e <code>cenario.json</code> ao abrir o arquivo diretamente (<code>file://</code>).</p>
        <p style="margin-top:12px;">No terminal do VS Code dentro desta pasta, execute:<br/><code>python -m http.server 8000</code><br/>e acesse <b>http://localhost:8000</b>.</p>
      </div>`;
    return;
  }

  buildWarehouse(scene, renderer, addCollider);
  cenario.portoes.forEach((g) => buildGate(scene, g, addCollider, state.gates));
  cenario.linhas.forEach((l) => buildConveyorLine(scene, l, addCollider, state.animRegistry));
  cenario.obstaculos.forEach((o) => {
    const built = buildObstacle(scene, o, addCollider);
    state.obstaclesMap[o.id] = built;
    state.interactables.push({
      id: o.id,
      label: `Inspecionar ${o.id} (${o.norma})`,
      x: o.x,
      z: o.z,
      raio: 2.35,
      onInteract: () => ihm.openObstacleIHM(built)
    });
  });

  avatarObj = buildAvatar(scene, cenario.avatar);

  cenario.triggers.forEach((tr) => {
    state.interactables.push({
      id: tr.id,
      label: tr.label,
      x: tr.x,
      z: tr.z,
      raio: tr.raio,
      onInteract: () => tr.acao === 'vestiario_nr6' ? ihm.openVestiarioIHM() : ihm.openTurnoPanel()
    });
  });

  syncWorldFromSession();

  if (!session.autenticado) {
    ihm.openLoginModal();
  }

  animate();
}

const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsAccum = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (epiWarnCooldown > 0) epiWarnCooldown -= dt;
  if (state.activeEventBannerTimer > 0) {
    state.activeEventBannerTimer -= dt;
    if (state.activeEventBannerTimer <= 0) eventToast.classList.add('hidden');
  }

  // FPS
  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    hudFps.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
    fpsFrames = 0; fpsAccum = 0;
  }

  // Animação das 3 esteiras
  Object.values(state.animRegistry.lines).forEach((l) => {
    if (l.status === 'parada') return;
    const speed = l.status === 'alerta' ? 0.15 : 0.65;
    l.beltTex.offset.y -= dt * speed * 0.7;
    l.parts.forEach((box) => {
      box.position.z += dt * speed;
      if (box.position.z > l.maxZ) box.position.z = l.minZ;
    });
  });

  // Marcadores 5S girando suavemente
  Object.values(state.obstaclesMap).forEach((o) => {
    if (o.marker.visible) o.marker.rotation.y += dt * 2.2;
  });

  // Portões deslizantes
  Object.values(state.gates).forEach((g) => {
    const targetX = g.isOpen ? g.openX : g.closedX;
    g.panel.position.x = THREE.MathUtils.lerp(g.panel.position.x, targetX, Math.min(1, dt * 6));
  });

  // Relógio de turno
  if (session.autenticado) updateShiftSimulation(dt);

  // Movimento Avatar
  if (avatarObj && !state.uiOpen) {
    let moveZ = 0, moveX = 0;
    if (keys['KeyW'] || keys['ArrowUp']) moveZ += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveZ -= 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
      let dx, dz;
      if (state.mode2D) {
        dx = moveX; dz = -moveZ;
      } else {
        dx = -Math.sin(camYaw) * moveZ + Math.cos(camYaw) * moveX;
        dz = -Math.cos(camYaw) * moveZ - Math.sin(camYaw) * moveX;
      }
      const len = Math.hypot(dx, dz);
      dx /= len; dz /= len;

      const sp = cenario.avatar.velocidade;
      const nx = avatarObj.root.position.x + dx * sp * dt;
      const nz = avatarObj.root.position.z + dz * sp * dt;
      if (!collidesAt(nx, avatarObj.root.position.z)) avatarObj.root.position.x = nx;
      if (!collidesAt(avatarObj.root.position.x, nz)) avatarObj.root.position.z = nz;

      const targetAngle = Math.atan2(dx, dz);
      let diff = targetAngle - avatarObj.visual.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      avatarObj.visual.rotation.y += diff * Math.min(1, dt * 12);

      avatarObj.walkCycle += dt * 9.5;
      const swing = Math.sin(avatarObj.walkCycle) * 0.55;
      avatarObj.leftLeg.rotation.x = swing;
      avatarObj.rightLeg.rotation.x = -swing;
      avatarObj.leftArm.rotation.x = -swing * 0.7;
      avatarObj.rightArm.rotation.x = swing * 0.7;
    } else {
      avatarObj.leftLeg.rotation.x = THREE.MathUtils.lerp(avatarObj.leftLeg.rotation.x, 0, dt * 10);
      avatarObj.rightLeg.rotation.x = THREE.MathUtils.lerp(avatarObj.rightLeg.rotation.x, 0, dt * 10);
      avatarObj.leftArm.rotation.x = THREE.MathUtils.lerp(avatarObj.leftArm.rotation.x, 0, dt * 10);
      avatarObj.rightArm.rotation.x = THREE.MathUtils.lerp(avatarObj.rightArm.rotation.x, 0, dt * 10);
    }

    // Telemetria 0,5s (3D e 2D - Seção 5.1)
    state.telemetryTimer += dt;
    if (state.telemetryTimer >= 0.5) {
      state.telemetryTimer = 0;
      const pos = avatarObj.root.position;
      const last = state.spaghettiPoints[state.spaghettiPoints.length - 1];
      const step = Math.hypot(pos.x - last.x, pos.z - last.z);
      if (step >= 0.05) {
        state.spaghettiPoints.push({ x: Number(pos.x.toFixed(2)), z: Number(pos.z.toFixed(2)) });
        if (session.rodadaAtual === 'Antes') {
          session.distanciaAntesM += step;
          session.spaghettiAntes = state.spaghettiPoints;
        } else {
          session.distanciaDepoisM += step;
          session.spaghettiDepois = state.spaghettiPoints;
        }
        saveToLocalStorage(session);
        updateSpaghettiGeometry();
        syncUI();
      }
    }

    // Detecção de gatilhos próximos (Tecla E)
    activeInteractable = null;
    let bestDist = Infinity;
    for (const item of state.interactables) {
      const dist = Math.hypot(avatarObj.root.position.x - item.x, avatarObj.root.position.z - item.z);
      if (dist <= item.raio && dist < bestDist) {
        bestDist = dist;
        activeInteractable = item;
      }
    }
    if (activeInteractable) {
      interactLabel.textContent = activeInteractable.label;
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }

    // Câmera 3ª pessoa
    const p = avatarObj.root.position;
    const horiz = camDist * Math.cos(camPitch);
    const vert = camDist * Math.sin(camPitch);
    camera3D.position.set(p.x + horiz * Math.sin(camYaw), p.y + 1.48 + vert, p.z + horiz * Math.cos(camYaw));
    camera3D.lookAt(p.x, p.y + 1.35, p.z);
  }

  renderer.render(scene, state.mode2D ? camera2D : camera3D);
}

init();
