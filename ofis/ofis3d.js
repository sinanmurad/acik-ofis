// Açık Ofis — 3D ofis girişi.
// index.html içindeki window.AO köprüsünü kullanır: odalar, start(id), done().
// WebGL yoksa veya hata olursa sessizce kapanır; liste görünümü her zaman çalışır.
import * as THREE from './three.module.min.js';

const AO = window.AO;
const kap = document.getElementById('ofis');
if (AO && kap) { try { kur(); } catch (e) { console.warn('3D ofis açılamadı', e); kapat(); } }

function kapat() {
  document.documentElement.classList.add('no3d');
  if (kap) kap.remove();
}

function kur() {
  // ---------- sabitler ----------
  const ODA_G = 5.0, ODA_D = 4.2, ARA_X = 5.7, ARA_Z = 5.5;
  const MAVI = 0x0b4f8a, ACIK_MAVI = 0x9cc2ff, SARI = 0xffc21a;
  const ROL = {
    cv: { ad: 'İK uzmanı', gomlek: 0x1d4ed8, sac: 0x2b1d16, aks: 'gozluk' },
    yazi: { ad: 'Editör', gomlek: 0x7c3aed, sac: 0x5b3a1e, aks: 'topuz' },
    ogren: { ad: 'Öğretmen', gomlek: 0x0f766e, sac: 0x9ca3af, aks: 'gozluk' },
    foto: { ad: 'Fotoğrafçı', gomlek: 0x111827, sac: 0x7c2d12, aks: 'sapka' },
    asistan: { ad: 'Asistan', gomlek: 0x0e7490, sac: 0x1c1917, aks: 'kulaklik' },
    video: { ad: 'Yönetmen', gomlek: 0xb91c1c, sac: 0x1c1917, aks: 'sapka' },
    insta: { ad: 'Sosyal medya', gomlek: 0xdb2777, sac: 0xa16207, aks: 'topuz' },
    youtube: { ad: 'Yayıncı', gomlek: 0x334155, sac: 0x0c0a09, aks: 'kulaklik' },
    muzik: { ad: 'Besteci', gomlek: 0x4d7c0f, sac: 0x3f2a1d, aks: 'kulaklik' },
    esnaf: { ad: 'Esnaf danışmanı', gomlek: 0xc2410c, sac: 0x292524, aks: 'gozluk' },
  };
  const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- renderer ----------
  const canvasKap = kap.querySelector('.ofis-sahne');
  const etiketKap = kap.querySelector('.ofis-et');
  const notEl = document.getElementById('ofisNot');
  let mobil = kap.clientWidth < 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('WebGL yok');
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobil ? 1.5 : 2));
  renderer.shadowMap.enabled = !mobil;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasKap.appendChild(renderer.domElement);
  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(34, 1, 0.1, 300);

  sahne.add(new THREE.HemisphereLight(0xf2f7ff, 0x5b7bb0, 1.5));
  const gunes = new THREE.DirectionalLight(0xffffff, 1.7);
  gunes.position.set(10, 22, 14);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  gunes.shadow.bias = -0.0005;
  gunes.shadow.radius = 4;
  sahne.add(gunes, gunes.target);

  // ---------- ortak geometri / malzeme ----------
  const G = {
    kutu: new THREE.BoxGeometry(1, 1, 1),
    sil: new THREE.CylinderGeometry(1, 1, 1, 20),
    kure: new THREE.SphereGeometry(1, 22, 14),
    yarim: new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    kapsul: new THREE.CapsuleGeometry(1, 1, 5, 12),
    disk: new THREE.CircleGeometry(1, 40),
    duz: new THREE.PlaneGeometry(1, 1),
    torus: new THREE.TorusGeometry(1, 0.1, 10, 36),
    yay: new THREE.TorusGeometry(1, 0.12, 8, 20, Math.PI),
  };
  const mat = (renk, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: renk, roughness: 0.7 }, o));
  const M = {
    masa: mat(0xffffff, { roughness: 0.45 }), ayak: mat(0x94a3b8, { metalness: 0.5, roughness: 0.4 }),
    koyu: mat(0x1e293b), sandalye: mat(0x1e3a5f), ten: mat(0xf1c6a3), goz: mat(0x0f172a),
    duvar: mat(0xf8fbff, { roughness: 0.9 }), mavi: mat(MAVI), acik: mat(ACIK_MAVI),
    yaprak: mat(0x2f9e57), saksi: mat(0xffffff), kagit: mat(0xfafafa), sari: mat(SARI, { emissive: SARI, emissiveIntensity: 0.25 }),
  };
  const kutu = (w, h, d, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(G.kutu, m); k.scale.set(w, h, d); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; return k; };
  const sil = (r, h, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(G.sil, m); k.scale.set(r, h, r); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; return k; };
  const kure = (r, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(G.kure, m); k.scale.setScalar(r); k.position.set(x, y, z); k.castShadow = true; return k; };

  const ekle = (g, m) => { g.add(m); return m; };
  function bitki(b = 1) {
    const g = new THREE.Group();
    g.add(sil(0.2 * b, 0.36 * b, M.saksi, 0, 0.18 * b, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const y = kure(1, M.yaprak, Math.cos(a) * 0.1 * b, 0.55 * b, Math.sin(a) * 0.1 * b);
      y.scale.set(0.07 * b, 0.36 * b, 0.17 * b); y.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      g.add(y);
    }
    return g;
  }
  function tripod(yuk) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const b = kutu(0.03, yuk, 0.03, M.koyu, Math.cos(a) * 0.15, yuk / 2 - 0.02, Math.sin(a) * 0.15);
      b.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
      g.add(b);
    }
    return g;
  }

  // ---------- odaya özel eşyalar ----------
  const ESYA = {
    cv(g) { const d = kutu(0.55, 1.1, 0.5, mat(0xcbd5e1), 2.2, 0.55, -1.5); g.add(d); for (let i = 0; i < 3; i++) g.add(kutu(0.4, 0.04, 0.02, M.koyu, 2.2, 0.3 + i * 0.33, -1.24)); },
    yazi(g) { for (let i = 0; i < 3; i++) g.add(kutu(0.32, 0.05 + i * 0.03, 0.42, M.kagit, -0.5 + i * 0.02, 0.81 + i * 0.03, 0.05)); g.add(kutu(0.9, 0.04, 0.6, mat(0x8b5e3c), 2.1, 0.7, -1.4)); g.add(kutu(0.05, 0.7, 0.05, M.ayak, 2.1, 0.35, -1.4)); },
    ogren(g) {
      g.add(kutu(1.5, 1.6, 0.35, mat(0x9a6b45), 1.95, 0.8, -1.85));
      const renk = [0xef4444, 0x3b82f6, 0x22c55e, 0xeab308, 0xa855f7, 0xf97316];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) g.add(kutu(0.16, 0.36, 0.26, mat(renk[(i + r) % 6]), 1.4 + i * 0.21, 0.32 + r * 0.5, -1.75));
    },
    foto(g) {
      const t = tripod(1.2); t.position.set(1.9, 0, -1.2); g.add(t);
      g.add(kutu(0.32, 0.22, 0.2, M.koyu, 1.9, 1.3, -1.2)); ekle(g, sil(0.08, 0.16, M.koyu, 1.9, 1.3, -1.05)).rotation.x = Math.PI / 2;
      const s = tripod(1.5); s.position.set(-2.1, 0, -1.4); g.add(s);
      g.add(kutu(0.7, 0.7, 0.12, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }), -2.1, 1.75, -1.4));
    },
    asistan(g) {
      g.add(kutu(1.1, 0.8, 0.05, M.duvar, 2.0, 1.55, -2.05));
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) g.add(kutu(0.18, 0.14, 0.02, (r + i) % 3 ? M.acik : M.sari, 1.66 + i * 0.23, 1.75 - r * 0.2, -2.02));
      g.add(kutu(0.04, 1.2, 0.04, M.ayak, 2.0, 0.6, -2.05));
    },
    video(g) {
      const t = tripod(1.0); t.position.set(2.0, 0, -1.0); g.add(t);
      g.add(kutu(0.45, 0.3, 0.3, M.koyu, 2.0, 1.15, -1.0));
      const film = new THREE.Mesh(G.torus, M.koyu); film.scale.setScalar(0.16); film.position.set(1.85, 1.45, -1.0); film.rotation.y = Math.PI / 2; g.add(film);
      const film2 = film.clone(); film2.position.x = 2.15; g.add(film2);
      g.add(kutu(0.5, 0.06, 0.35, M.koyu, -2.1, 0.06, 1.3)); // klaket
      ekle(g, kutu(0.5, 0.06, 0.35, mat(0xffffff), -2.1, 0.12, 1.28)).rotation.x = -0.4;
    },
    insta(g) {
      const h = new THREE.Mesh(G.torus, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.9 })); h.scale.setScalar(0.35); h.position.set(2.0, 1.55, -1.2); g.add(h);
      g.add(kutu(0.04, 1.5, 0.04, M.koyu, 2.0, 0.75, -1.2));
      g.add(kutu(0.14, 0.26, 0.02, M.koyu, 2.0, 1.55, -1.2));
      g.add(kure(0.12, mat(0xf472b6), -0.6, 0.92, 0.1));
    },
    youtube(g) {
      g.add(kutu(1.0, 0.7, 0.05, mat(0xef4444), 2.0, 1.6, -2.05));
      const ok = new THREE.Mesh(new THREE.CircleGeometry(0.18, 3), mat(0xffffff)); ok.position.set(2.02, 1.6, -2.02); g.add(ok);
      g.add(kutu(0.04, 1.25, 0.04, M.ayak, 2.0, 0.62, -2.05));
      g.add(sil(0.06, 0.3, M.koyu, -0.55, 0.98, 0.15)); g.add(kure(0.08, mat(0x64748b), -0.55, 1.15, 0.15));
    },
    muzik(g) {
      for (const x of [1.6, 2.4]) { g.add(kutu(0.5, 0.9, 0.45, M.koyu, x, 0.45, -1.6)); const d = ekle(g, new THREE.Mesh(G.disk, mat(0x475569))); d.position.set(x, 0.55, -1.37); d.scale.setScalar(0.17); }
      g.add(sil(0.02, 1.3, M.koyu, -2.1, 0.65, 0.6)); g.add(kure(0.1, mat(0x94a3b8), -2.1, 1.35, 0.6));
    },
    esnaf(g) {
      g.add(kutu(1.6, 0.9, 0.55, mat(0xf5e6c8), 1.8, 0.45, -1.6));
      for (let i = 0; i < 6; i++) ekle(g, kutu(0.27, 0.06, 0.7, i % 2 ? M.duvar : mat(0xdc2626), 1.12 + i * 0.27, 1.75, -1.55)).rotation.x = 0.3;
      g.add(kutu(0.04, 1.75, 0.04, M.ayak, 1.05, 0.87, -1.85)); g.add(kutu(0.04, 1.75, 0.04, M.ayak, 2.55, 0.87, -1.85));
      for (let i = 0; i < 3; i++) g.add(kure(0.1, mat([0xf97316, 0x22c55e, 0xeab308][i]), 1.4 + i * 0.35, 1.0, -1.5));
    },
  };

  // ---------- karakter (kameraya, yani +z'ye bakar) ----------
  function karakter(r) {
    const g = new THREE.Group();
    const gomlek = mat(r.gomlek), sac = mat(r.sac), pant = mat(0x1f2937);
    const govde = new THREE.Group(); govde.position.y = 0.58; g.add(govde);
    const tors = new THREE.Mesh(G.kapsul, gomlek); tors.scale.set(0.23, 0.19, 0.17); tors.position.y = 0.33; tors.castShadow = true; govde.add(tors);
    const kafa = new THREE.Group(); kafa.position.y = 0.8; govde.add(kafa);
    kafa.add(kure(0.23, M.ten));
    const s = new THREE.Mesh(G.yarim, sac); s.scale.set(0.245, 0.2, 0.245); s.position.y = 0.03; s.rotation.x = -0.3; kafa.add(s);
    for (const x of [-0.075, 0.075]) kafa.add(kure(0.028, M.goz, x, 0.01, 0.21));
    const agiz = kutu(0.07, 0.02, 0.01, mat(0x9a3412), 0, -0.08, 0.22); agiz.castShadow = false; kafa.add(agiz);
    if (r.aks === 'gozluk') { const c = kutu(0.28, 0.025, 0.02, M.goz, 0, 0.015, 0.225); c.castShadow = false; kafa.add(c); }
    if (r.aks === 'topuz') kafa.add(kure(0.11, sac, 0, 0.2, -0.12));
    if (r.aks === 'sapka') { kafa.add(sil(0.25, 0.1, sac, 0, 0.17, 0)); kafa.add(kutu(0.26, 0.025, 0.16, sac, 0, 0.13, 0.22)); }
    if (r.aks === 'kulaklik') { const k = new THREE.Mesh(G.yay, M.koyu); k.scale.setScalar(0.25); k.position.y = 0.02; kafa.add(k); for (const x of [-0.25, 0.25]) kafa.add(kutu(0.06, 0.12, 0.1, mat(MAVI), x, -0.01, 0)); }
    const kollar = [];
    for (const x of [-0.26, 0.26]) {
      const o = new THREE.Group(); o.position.set(x, 0.52, 0);
      const k = new THREE.Mesh(G.kapsul, gomlek); k.scale.set(0.065, 0.19, 0.065); k.position.y = -0.21; k.castShadow = true; o.add(k);
      o.add(kure(0.065, M.ten, 0, -0.45, 0));
      govde.add(o); kollar.push(o);
    }
    // teslim edilecek kağıt (sağ elde, başta gizli)
    const kagit = new THREE.Group(); kagit.visible = false; kagit.position.set(0, -0.5, 0.05); kagit.rotation.x = Math.PI / 2;
    const yaprak = kutu(0.3, 0.4, 0.008, M.kagit, 0, -0.17, 0); kagit.add(yaprak);
    for (let i = 0; i < 5; i++) { const c = kutu(0.2 - (i % 2) * 0.06, 0.018, 0.002, mat(MAVI), -0.02, -0.05 - i * 0.055, 0.006); c.castShadow = false; kagit.add(c); }
    kollar[1].add(kagit);
    for (const x of [-0.11, 0.11]) {
      g.add(kutu(0.14, 0.13, 0.46, pant, x, 0.58, 0.2));
      g.add(kutu(0.13, 0.48, 0.14, pant, x, 0.31, 0.42));
      g.add(kutu(0.14, 0.07, 0.22, M.goz, x, 0.04, 0.48));
    }
    return { g, govde, kafa, kollar, agiz, kagit, faz: Math.random() * 10 };
  }

  // ---------- zemin dokusu (planda kareli kâğıt) ----------
  function kareliDoku() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#dfe9f7'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = 'rgba(11,79,138,.18)'; x.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
    x.strokeStyle = 'rgba(11,79,138,.08)'; x.lineWidth = 1;
    for (let i = 0; i <= 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  const zeminDoku = kareliDoku();
  function yaziDoku(metin) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    const x = c.getContext('2d');
    x.font = '800 112px Archivo, "Segoe UI", Arial, sans-serif';
    x.fillStyle = 'rgba(11,79,138,.55)'; x.textBaseline = 'middle';
    x.fillText(metin.toLocaleUpperCase('tr-TR'), 8, 84);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return { t, w: Math.min(1, (x.measureText(metin.toLocaleUpperCase('tr-TR')).width + 16) / 1024) };
  }

  // ---------- yerleşim ----------
  const dunya = new THREE.Group(); sahne.add(dunya);
  let odalar = [], kolon = 5, boyut = { gx: 0, gz: 0 }, ekstralar = [];
  const isaretlenen = []; // tıklanabilir meshler

  function yerlesim() {
    dunya.clear(); odalar = []; ekstralar = []; isaretlenen.length = 0;
    for (const e of etiketKap.querySelectorAll('.ofis-tag')) e.remove();
    const n = AO.odalar.length;
    kolon = mobil ? 2 : 5;
    const satir = Math.ceil(n / kolon);
    const KAY = -0.9; // odaları biraz arkaya al, önde koridor kalsın
    const arka = -((satir - 1) * ARA_Z) / 2 + KAY - ODA_D / 2 - 0.5;
    const onKenar = ((satir - 1) * ARA_Z) / 2 + KAY + ODA_D / 2;
    const onZ = onKenar + 1.25;
    const gx = kolon * ARA_X + 1.2, gz = onZ + 1.1 - arka;
    boyut = { gx, gz, merkezZ: arka + gz / 2 };
    const z0 = arka;
    // zemin
    zeminDoku.repeat.set(gx / 4, gz / 4);
    const zemin = new THREE.Mesh(G.kutu, new THREE.MeshStandardMaterial({ map: zeminDoku, roughness: 0.95 }));
    zemin.scale.set(gx, 0.3, gz); zemin.position.set(0, -0.15, z0 + gz / 2); zemin.receiveShadow = true;
    dunya.add(zemin);
    // kenar çizgisi (plan kenarı)
    const kenar = new THREE.MeshBasicMaterial({ color: MAVI });
    dunya.add(kutu(gx + 0.1, 0.06, 0.08, kenar, 0, 0.0, z0), kutu(gx + 0.1, 0.06, 0.08, kenar, 0, 0, z0 + gz), kutu(0.08, 0.06, gz, kenar, -gx / 2, 0, z0 + gz / 2), kutu(0.08, 0.06, gz, kenar, gx / 2, 0, z0 + gz / 2));
    // arka duvar
    dunya.add(kutu(gx, 1.3, 0.18, M.duvar, 0, 0.65, z0 - 0.05));
    dunya.add(kutu(gx, 0.08, 0.2, M.mavi, 0, 1.32, z0 - 0.05));

    AO.odalar.forEach((o, i) => {
      const k = i % kolon, s = Math.floor(i / kolon);
      const buSatir = Math.min(kolon, n - s * kolon);
      const x = (k - (buSatir - 1) / 2) * ARA_X;
      const z = (s - (satir - 1) / 2) * ARA_Z + KAY;
      odalar.push(odaYap(o, x, z));
    });

    // koridor: duyuru panosu ve öneri kutusu
    const kx = (kolon - 1) / 2 * ARA_X;
    ekstralar.push(panoYap(-kx, onZ));
    ekstralar.push(kutuYap(kx, onZ));
    for (const [x, z] of [[-gx / 2 + 0.6, z0 + 0.6], [gx / 2 - 0.6, z0 + 0.6]]) { const b = bitki(1.2); b.position.set(x, 0, z); dunya.add(b); }

    const s = Math.max(gx, gz) * 0.62;
    Object.assign(gunes.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 80 });
    gunes.shadow.camera.updateProjectionMatrix();
  }

  function odaYap(o, x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); dunya.add(g);
    const r = Object.assign({ ad: 'Uzman', gomlek: 0x2563eb, sac: 0x1c1917 }, ROL[o.id] || {}, o.rol ? { ad: o.rol } : {});
    // halı
    const haliMat = mat(0xf4f8ff, { roughness: 0.95 });
    const hali = kutu(ODA_G, 0.04, ODA_D, haliMat, 0, 0.02, 0); hali.castShadow = false; hali.userData.id = o.id; g.add(hali); isaretlenen.push(hali);
    const kenarMat = new THREE.MeshBasicMaterial({ color: MAVI });
    for (const [w, d, kx, kz] of [[ODA_G, 0.07, 0, -ODA_D / 2], [ODA_G, 0.07, 0, ODA_D / 2], [0.07, ODA_D, -ODA_G / 2, 0], [0.07, ODA_D, ODA_G / 2, 0]]) { const e = kutu(w, 0.05, d, kenarMat, kx, 0.05, kz); e.castShadow = false; g.add(e); }
    // alçak bölme duvarları (arka + sol yarım)
    g.add(kutu(ODA_G, 1.0, 0.1, M.duvar, 0, 0.5, -ODA_D / 2 - 0.02));
    g.add(kutu(0.1, 1.0, ODA_D * 0.55, M.duvar, -ODA_G / 2 - 0.02, 0.5, -ODA_D / 2 + ODA_D * 0.275));
    // masa (karakter masanın arkasında, kameraya bakar)
    const masa = new THREE.Group(); masa.position.set(0, 0, -0.35); g.add(masa);
    masa.add(kutu(1.7, 0.07, 0.8, M.masa, 0, 0.76, 0));
    masa.add(kutu(1.66, 0.6, 0.04, M.masa, 0, 0.42, 0.37)); // ön panel
    for (const xx of [-0.8, 0.8]) masa.add(kutu(0.05, 0.73, 0.75, M.masa, xx, 0.37, 0));
    // dizüstü: ekran karaktere dönük
    masa.add(kutu(0.62, 0.025, 0.42, mat(0xcbd5e1, { metalness: 0.5, roughness: 0.35 }), 0.05, 0.81, 0.02));
    const kapak = new THREE.Group(); kapak.position.set(0.05, 0.82, 0.22); kapak.rotation.x = 0.25; masa.add(kapak);
    kapak.add(kutu(0.62, 0.42, 0.02, mat(0xcbd5e1, { metalness: 0.5, roughness: 0.35 }), 0, 0.21, 0));
    const ekranMat = new THREE.MeshStandardMaterial({ color: 0x0b1a2e, emissive: ACIK_MAVI, emissiveIntensity: 0.7 });
    const ekran = new THREE.Mesh(G.duz, ekranMat); ekran.scale.set(0.56, 0.36, 1); ekran.position.set(0, 0.21, -0.012); ekran.rotation.y = Math.PI; kapak.add(ekran);
    // masa lambası
    const lamba = new THREE.Group(); lamba.position.set(-0.62, 0.8, -0.1); masa.add(lamba);
    lamba.add(sil(0.09, 0.03, M.koyu, 0, 0.015, 0));
    lamba.add(sil(0.015, 0.45, M.koyu, 0, 0.24, 0));
    const ampulMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: SARI, emissiveIntensity: 0 });
    lamba.add(kure(0.07, ampulMat, 0, 0.46, 0.06));
    const sapka = new THREE.Mesh(G.yarim, M.koyu); sapka.scale.set(0.14, 0.11, 0.14); sapka.position.set(0, 0.47, 0.06); lamba.add(sapka);
    // sandalye + karakter (masanın arkasında)
    const sandalye = new THREE.Group(); sandalye.position.set(0, 0, -1.25); g.add(sandalye);
    sandalye.add(kutu(0.52, 0.07, 0.5, M.sandalye, 0, 0.5, 0));
    sandalye.add(kutu(0.5, 0.62, 0.07, M.sandalye, 0, 0.86, -0.27));
    sandalye.add(sil(0.04, 0.36, M.ayak, 0, 0.27, 0));
    sandalye.add(sil(0.26, 0.04, M.ayak, 0, 0.05, 0));
    const k = karakter(r); k.g.position.set(0, 0, -1.25); g.add(k.g);
    // ışık havuzu (oda bitince yanar)
    const havuzMat = new THREE.MeshBasicMaterial({ color: SARI, transparent: true, opacity: 0, depthWrite: false });
    const havuz = new THREE.Mesh(G.disk, havuzMat); havuz.rotation.x = -Math.PI / 2; havuz.scale.setScalar(2.2); havuz.position.set(0, 0.045, -0.4); g.add(havuz);
    // vurgulama halkası
    const halkaMat = new THREE.MeshBasicMaterial({ color: SARI, transparent: true, opacity: 0 });
    const halka = kutu(ODA_G + 0.18, 0.02, ODA_D + 0.18, halkaMat, 0, 0.005, 0); halka.castShadow = false; g.add(halka);
    // eşyalar + bitki
    if (ESYA[o.id]) { const eg = new THREE.Group(); eg.scale.setScalar(0.86); ESYA[o.id](eg); g.add(eg); }
    const b = bitki(0.8); b.position.set(ODA_G / 2 - 0.4, 0, ODA_D / 2 - 0.4); g.add(b);

    // etiket (erişilebilir buton)
    const et = document.createElement('button');
    et.type = 'button'; et.className = 'ofis-tag';
    et.innerHTML = `<b>${esc(o.oda || o.ad)}</b><small>${esc(o.kisa || '')}</small>`;
    et.setAttribute('aria-label', `${o.oda}: ${o.ad}`);
    et.addEventListener('click', () => sec(o.id));
    et.addEventListener('pointerenter', () => { uzerinde = o.id; });
    et.addEventListener('pointerleave', () => { if (uzerinde === o.id) uzerinde = null; });
    etiketKap.appendChild(et);

    return { id: o.id, g, k, rol: r, ekranMat, ampulMat, havuzMat, halkaMat, haliMat, et, merkez: new THREE.Vector3(x, 0, z), yanik: 0 };
  }

  function panoYap(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); dunya.add(g);
    g.add(kutu(1.5, 1.0, 0.06, mat(0xc89b6d), 0, 1.25, 0));
    const renk = [0xfde047, 0xfca5a5, 0x93c5fd, 0x86efac, 0xfde047, 0xfdba74];
    renk.forEach((r, i) => { const n = kutu(0.3, 0.3, 0.02, mat(r), -0.5 + (i % 3) * 0.5, 1.45 - Math.floor(i / 3) * 0.4, 0.04); n.rotation.z = (i % 2 ? 0.08 : -0.06); g.add(n); });
    g.add(kutu(0.05, 1.0, 0.05, M.ayak, -0.6, 0.5, 0), kutu(0.05, 1.0, 0.05, M.ayak, 0.6, 0.5, 0));
    const hedef = kutu(1.6, 1.8, 0.4, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.9, 0); hedef.userData.ekstra = 'pano'; g.add(hedef); isaretlenen.push(hedef);
    const et = document.createElement('button'); et.type = 'button'; et.className = 'ofis-tag kucuk';
    et.innerHTML = '<b>Duyuru panosu</b><small>Kurs almadan önce bak</small>';
    et.addEventListener('click', () => ekstraAc('pano'));
    etiketKap.appendChild(et);
    return { g, et, y: 1.95 };
  }
  function kutuYap(x, z) {
    const g = new THREE.Group(); g.position.set(x, 0, z); dunya.add(g);
    g.add(kutu(0.7, 0.75, 0.55, mat(MAVI), 0, 0.85, 0));
    g.add(kutu(0.4, 0.04, 0.02, M.koyu, 0, 1.0, 0.28));
    g.add(kutu(0.05, 0.5, 0.05, M.ayak, 0, 0.25, 0));
    const zarf = kutu(0.3, 0.2, 0.02, M.kagit, 0, 1.32, 0.1); zarf.rotation.x = -0.3; g.add(zarf);
    const hedef = kutu(0.9, 1.6, 0.8, new THREE.MeshBasicMaterial({ visible: false }), 0, 0.8, 0); hedef.userData.ekstra = 'kutu'; g.add(hedef); isaretlenen.push(hedef);
    const et = document.createElement('button'); et.type = 'button'; et.className = 'ofis-tag kucuk';
    et.innerHTML = '<b>Öneri kutusu</b><small>İstek, şikayet, yeni konu</small>';
    et.addEventListener('click', () => ekstraAc('kutu'));
    etiketKap.appendChild(et);
    return { g, et, y: 1.7, zarf };
  }

  function ekstraAc(tur) {
    if (tur === 'pano') { const el = document.getElementById('kurs'); if (el) el.scrollIntoView({ behavior: azHareket ? 'auto' : 'smooth' }); }
    else { const f = document.getElementById('fb'); const d = f && f.closest('details'); if (d) { d.open = true; d.scrollIntoView({ behavior: azHareket ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => document.getElementById('fbMsg')?.focus({ preventScroll: true }), 500); } }
  }

  // ---------- kamera ----------
  const kam = { az: 0, egim: 50, hedef: new THREE.Vector3(), mesafe: 30 };
  const simdi = { az: 0, egim: 50, hedef: new THREE.Vector3(), mesafe: 30 };
  let odak = null;
  function genelMesafe() {
    const a = kap.clientWidth / Math.max(1, kap.clientHeight);
    const vfov = THREE.MathUtils.degToRad(kamera.fov);
    const yatay = boyut.gx * 1.08, dikey = boyut.gz * Math.sin(THREE.MathUtils.degToRad(kam.egim)) + (mobil ? 3.4 : 2.2);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * a);
    return Math.max(yatay / 2 / Math.tan(hfov / 2), dikey / 2 / Math.tan(vfov / 2)) * 1.06;
  }
  function hedefle(anlik) {
    if (odak) {
      const o = odalar.find(x => x.id === odak);
      const icinde = document.body.classList.contains('flow');
      kam.hedef.copy(o.merkez).add(new THREE.Vector3(0, icinde ? 1.3 : 0.7, icinde ? -0.8 : -0.3));
      kam.mesafe = icinde ? (mobil ? 10.5 : 8.2) : (mobil ? 8.5 : 7.5); kam.egim = icinde ? 27 : 34;
    }
    else { kam.hedef.set(0, 0, boyut.merkezZ + (mobil ? 0.7 : 0)); kam.egim = mobil ? 58 : 50; kam.mesafe = genelMesafe(); }
    if (anlik) { simdi.hedef.copy(kam.hedef); simdi.az = kam.az; simdi.egim = kam.egim; simdi.mesafe = kam.mesafe; }
  }
  function kameraUygula(dt) {
    const k = azHareket ? 1 : 1 - Math.pow(0.004, dt);
    simdi.hedef.lerp(kam.hedef, k); simdi.az += (kam.az - simdi.az) * k; simdi.egim += (kam.egim - simdi.egim) * k; simdi.mesafe += (kam.mesafe - simdi.mesafe) * k;
    const a = THREE.MathUtils.degToRad(simdi.az), e = THREE.MathUtils.degToRad(simdi.egim);
    kamera.position.set(simdi.hedef.x + Math.sin(a) * Math.cos(e) * simdi.mesafe, simdi.hedef.y + Math.sin(e) * simdi.mesafe, simdi.hedef.z + Math.cos(a) * Math.cos(e) * simdi.mesafe);
    kamera.lookAt(simdi.hedef);
  }

  // ---------- odanın içi: ajan gerçek bir çalışan gibi davranır ----------
  const balon = document.createElement('div'); balon.className = 'ofis-konusma'; balon.setAttribute('aria-hidden', 'true');
  etiketKap.appendChild(balon);
  const ic = { mod: null, t0: 0, sira: [], kilit: 0, selam: null, konusUntil: 0 };
  const sn = () => saat.elapsedTime;
  function konus(html, o = {}) {
    balon.innerHTML = html; balon.classList.toggle('sari', !!o.sari); balon.classList.add('acik');
    ic.konusUntil = sn() + (o.konusma ?? 1.4);
  }
  function modYap(mod) { ic.mod = mod; ic.t0 = sn(); }
  function sirayaKoy(fn, gecikme) { ic.sira.push({ fn, t: Math.max(sn(), ic.kilit) }); ic.kilit = Math.max(sn(), ic.kilit) + gecikme; }
  const odaRol = () => { const o = odalar.find(x => x.id === odak); return o ? o.rol.ad : 'Ajan'; };
  const yaziyor = '<span class="yaziyor"><i></i><i></i><i></i></span>';
  function odayaGir(id) {
    if (odak !== id) { odak = id; hedefle(true); }
    setTimeout(() => hedefle(false), 0);
    if (ic.selam !== id) {
      ic.selam = id; ic.sira = []; ic.kilit = 0;
      const n = (AO.odalar.find(o => o.id === id) || {}).n;
      modYap('karsila');
      konus(`<small>${esc(odaRol())}</small>Merhaba! Ben bu odanın ${esc(odaRol().toLocaleLowerCase('tr-TR'))}. Birkaç kısa soru soracağım, sonra isteğini hazırlayıp eline vereceğim.`, { konusma: 2.2 });
      ic.kilit = sn() + (azHareket ? 0 : 2.4);
    }
  }
  document.addEventListener('ao:soru', (e) => {
    const d = e.detail; odayaGir(d.id);
    sirayaKoy(() => { modYap('soru'); konus(`<small>${esc(odaRol())} · soru ${d.i + 1}/${d.n}</small>${esc(d.s)}`); }, 0);
  });
  document.addEventListener('ao:cevap', (e) => {
    if (!odak) return;
    ic.sira = []; ic.kilit = sn();
    sirayaKoy(() => { modYap('not'); konus(`<small>${esc(odaRol())}</small>Not aldım ${yaziyor}`, { konusma: 0.4 }); }, azHareket ? 0 : 0.9);
  });
  document.addEventListener('ao:calis', (e) => {
    if (!odak) return;
    ic.sira = []; ic.kilit = sn();
    sirayaKoy(() => { modYap('calis'); konus(`<small>${esc(odaRol())} çalışıyor</small>İsteğini yazıyorum ${yaziyor}`, { konusma: 0.5 }); }, 0);
  });
  document.addEventListener('ao:sonuc', (e) => {
    const d = e.detail; odayaGir(d.id);
    ic.sira = []; ic.kilit = sn();
    sirayaKoy(() => { modYap('teslim'); konus(`<small>${esc(odaRol())}</small>Hazır, al bakalım! Aşağıdan kopyala, ${esc(d.arac || 'yapay zeka')} açılınca yapıştır ve gönder.`, { sari: true, konusma: 2 }); }, 0);
  });

  // ---------- seçim ----------
  let uzerinde = null, gecis = null;
  function sec(id) {
    if (gecis) return;
    odak = id; kam.az = 0; hedefle(false);
    gecis = setTimeout(() => { gecis = null; AO.start(id); hedefle(false); }, azHareket ? 0 : 750);
  }
  document.addEventListener('ao:home', () => {
    clearTimeout(gecis); gecis = null;
    if (odak) { hedefle(true); odak = null; hedefle(false); }
    ic.mod = null; ic.selam = null; ic.sira = []; balon.classList.remove('acik');
    durumGuncelle();
  });
  document.addEventListener('ao:done', () => {
    durumGuncelle();
    if (odak && document.body.classList.contains('flow')) { modYap('mutlu'); konus(`<small>${esc(odaRol())}</small>Işığım yandı! Şimdi yapıştır, gönder. Cevap gelince sorularına dürüstçe cevap ver.`, { sari: true, konusma: 1.6 }); }
  });

  // fare / dokunma
  const isin = new THREE.Raycaster(), p = new THREE.Vector2();
  let surukle = null;
  function vur(e) {
    const r = renderer.domElement.getBoundingClientRect();
    p.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    isin.setFromCamera(p, kamera);
    return isin.intersectObjects(isaretlenen, false)[0];
  }
  renderer.domElement.addEventListener('pointerdown', (e) => { surukle = { x: e.clientX, y: e.clientY, az: kam.az, oynadi: false }; });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (surukle) {
      const dx = e.clientX - surukle.x;
      if (Math.abs(dx) > 6) surukle.oynadi = true;
      if (surukle.oynadi && !odak) kam.az = THREE.MathUtils.clamp(surukle.az - dx * 0.18, -32, 32);
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const v = vur(e);
    uzerinde = v ? (v.object.userData.id || null) : null;
    renderer.domElement.style.cursor = v ? 'pointer' : 'grab';
  });
  addEventListener('pointerup', (e) => {
    if (surukle && !surukle.oynadi && e.target === renderer.domElement && !document.body.classList.contains('flow')) {
      const v = vur(e);
      if (v && v.object.userData.id) sec(v.object.userData.id);
      else if (v && v.object.userData.ekstra) ekstraAc(v.object.userData.ekstra);
    }
    surukle = null;
  });
  renderer.domElement.addEventListener('pointerleave', () => { if (!surukle) uzerinde = null; });

  // ---------- durum (bitmiş odalar) ----------
  function durumGuncelle() {
    const d = AO.done() || {};
    let n = 0;
    for (const o of odalar) { o.bitti = !!d[o.id]; if (o.bitti) n++; o.et.classList.toggle('yandi', o.bitti); }
    if (notEl) notEl.innerHTML = n ? `<b>${n}/${odalar.length}</b> odanın ışığı yandı. Bir odaya gir, işini yaptır.` : 'Bir odaya gir: ajan 3 soru sorar, hazır isteği verir.';
  }

  // ---------- etiket konumları ----------
  const v3 = new THREE.Vector3();
  function etiketKonum(el, dunyaPos, orta) {
    v3.copy(dunyaPos).project(kamera);
    const w = kap.clientWidth, h = kap.clientHeight;
    const gizli = v3.z > 1 || Math.abs(v3.x) > 1.1 || Math.abs(v3.y) > 1.1;
    el.style.visibility = gizli ? 'hidden' : '';
    el.style.transform = `translate(${((v3.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-v3.y * 0.5 + 0.5) * h).toFixed(1)}px) translate(-50%, ${orta ? '-50%' : '-100%'})`;
  }

  // ---------- döngü ----------
  const saat = new THREE.Clock();
  const ofs = { x: 0, y: 0 };
  let gorunur = true, calisiyor = false;
  const io = new IntersectionObserver((g) => { gorunur = g[0].isIntersecting; baslat(); }, { threshold: 0.01 });
  io.observe(kap);
  document.addEventListener('visibilitychange', baslat);
  function aktif() { return gorunur && !document.hidden; }
  function baslat() { if (aktif() && !calisiyor) { calisiyor = true; saat.getDelta(); requestAnimationFrame(dongu); } }

  function dongu() {
    if (!aktif() && !gecis) { calisiyor = false; return; }
    const dt = Math.min(saat.getDelta(), 0.1), t = saat.elapsedTime;
    kameraUygula(dt);
    while (ic.sira.length && ic.sira[0].t <= t) ic.sira.shift().fn();
    for (const o of odalar) {
      const k = o.k, f = t + k.faz;
      const hover = uzerinde === o.id || odak === o.id;
      o.yanik += ((o.bitti ? 1 : 0) - o.yanik) * Math.min(1, dt * 3);
      o.ampulMat.emissiveIntensity = o.yanik * 2.2;
      o.havuzMat.opacity = o.yanik * 0.28;
      o.haliMat.color.setRGB(0.957 + o.yanik * 0.04, 0.973 - o.yanik * 0.02, 1 - o.yanik * 0.2);
      o.halkaMat.opacity += ((hover ? 0.95 : 0) - o.halkaMat.opacity) * Math.min(1, dt * 8);
      o.et.classList.toggle('hover', hover);
      if (azHareket) { k.kollar[0].rotation.x = k.kollar[1].rotation.x = -1.1; k.kagit.visible = odak === o.id && (ic.mod === 'teslim' || ic.mod === 'mutlu'); continue; }
      const m = odak === o.id ? ic.mod : null;
      k.kagit.visible = m === 'teslim' || m === 'mutlu';
      const konusuyor = m && t < ic.konusUntil;
      k.agiz.scale.y = 0.02 * (konusuyor ? 1 + Math.abs(Math.sin(t * 14)) * 2.2 : 1);
      if (m) {
        const gecen = t - ic.t0;
        k.kollar[1].rotation.z = 0; k.kafa.rotation.z = 0;
        if (m === 'karsila') {
          k.kollar[0].rotation.x = -0.4;
          k.kollar[1].rotation.x = -2.75 + Math.sin(f * 9) * 0.3; k.kollar[1].rotation.z = -0.35;
          k.kafa.rotation.x = -0.1; k.kafa.rotation.y = 0; k.kafa.rotation.z = Math.sin(f * 3) * 0.08;
          k.govde.position.y = 0.58 + Math.abs(Math.sin(f * 4.5)) * 0.03;
        } else if (m === 'soru') {
          k.kollar[0].rotation.x = -0.35; k.kollar[0].rotation.z = 0;
          k.kollar[1].rotation.x = -1.2 + Math.sin(f * 3) * 0.25; k.kollar[1].rotation.z = -0.2; // elini açıp anlatıyor
          k.kafa.rotation.x = -0.08; k.kafa.rotation.y = Math.sin(f * 0.8) * 0.06; k.kafa.rotation.z = Math.sin(f * 1.3) * 0.05;
          k.govde.position.y = 0.58;
        } else if (m === 'not') {
          k.kollar[0].rotation.x = -1.1; k.kollar[1].rotation.x = -1.1 + Math.sin(f * 18) * 0.12;
          k.kafa.rotation.x = 0.25 + Math.sin(gecen * 10) * 0.12; k.kafa.rotation.y = 0;
          k.govde.position.y = 0.58;
        } else if (m === 'calis') {
          k.kollar[0].rotation.x = -1.15 + Math.sin(f * 24) * 0.14;
          k.kollar[1].rotation.x = -1.15 + Math.sin(f * 24 + 1.4) * 0.14;
          k.kafa.rotation.x = 0.32 + Math.sin(f * 3) * 0.03; k.kafa.rotation.y = Math.sin(f * 1.7) * 0.12;
          k.govde.position.y = 0.58 + Math.abs(Math.sin(f * 12)) * 0.012;
          o.ekranMat.emissiveIntensity = 1.1 + 0.6 * Math.abs(Math.sin(f * 11));
        } else if (m === 'teslim') {
          k.kollar[0].rotation.x = -0.35;
          k.kollar[1].rotation.x = -1.75 + Math.sin(f * 2) * 0.05; k.kollar[1].rotation.z = -0.1; // kağıdı uzatıyor
          k.kafa.rotation.x = -0.12; k.kafa.rotation.y = 0;
          k.govde.position.y = 0.58;
        } else if (m === 'mutlu') {
          const z = Math.sin(f * 10) * 0.25;
          k.kollar[0].rotation.x = -2.8 + z; k.kollar[1].rotation.x = -2.8 - z;
          k.kafa.rotation.x = -0.15; k.kafa.rotation.y = 0;
          k.govde.position.y = 0.58 + Math.abs(Math.sin(f * 6)) * 0.05;
          if (gecen > 2.5) modYap('teslim');
        }
        if (m !== 'calis') o.ekranMat.emissiveIntensity = 0.6 + 0.15 * Math.sin(f * 6);
        continue;
      }
      if (hover) {
        // ayağa kalkmadan el sallar ve kameraya gülümser
        k.kollar[0].rotation.x = -1.05;
        k.kollar[1].rotation.x = -2.7 + Math.sin(f * 8) * 0.3; k.kollar[1].rotation.z = -0.3;
        k.kafa.rotation.x = -0.12; k.kafa.rotation.y = 0; k.kafa.rotation.z = Math.sin(f * 4) * 0.06;
        k.govde.position.y = 0.58 + Math.abs(Math.sin(f * 4)) * 0.02;
      } else {
        k.kollar[0].rotation.x = -1.1 + Math.sin(f * 15) * 0.1;
        k.kollar[1].rotation.x = -1.1 + Math.sin(f * 15 + 1.8) * 0.1; k.kollar[1].rotation.z = 0;
        k.kafa.rotation.x = 0.22 + Math.sin(f * 1.6) * 0.04; k.kafa.rotation.y = Math.sin(f * 0.5) * 0.2; k.kafa.rotation.z = 0;
        k.govde.position.y = 0.58 + Math.abs(Math.sin(f * 7.5)) * 0.01;
      }
      o.ekranMat.emissiveIntensity = 0.6 + 0.15 * Math.sin(f * 6);
    }
    if (ekstralar[1] && !azHareket) ekstralar[1].zarf.position.y = 1.32 + Math.sin(t * 2) * 0.04;
    // odanın içindeyken konuşma paneli ekranın bir kısmını kaplar: ajanı kalan alanın ortasına al
    {
      const w = kap.clientWidth, h = kap.clientHeight;
      let hx = 0, hy = 0;
      if (document.body.classList.contains('flow')) {
        const mp = document.querySelector('main.band');
        if (mp) {
          const pr = mp.getBoundingClientRect();
          if (pr.width < w * 0.6 && pr.right > w - 80) hx = (w - pr.left) / 2;
          else hy = Math.max(0, (h - pr.top) / 2);
        }
      }
      const kk = azHareket ? 1 : Math.min(1, dt * 6);
      ofs.x += (hx - ofs.x) * kk; ofs.y += (hy - ofs.y) * kk;
      if (Math.abs(ofs.x) + Math.abs(ofs.y) > 0.5) kamera.setViewOffset(w, h, ofs.x, ofs.y, w, h); else kamera.clearViewOffset();
    }
    renderer.render(sahne, kamera);
    for (const o of odalar) etiketKonum(o.et, v3.set(0, 0, 0).add(o.merkez).add(new THREE.Vector3(0, 0.05, ODA_D / 2)), true);
    if (odak && ic.mod) {
      const o = odalar.find(x => x.id === odak);
      const p3 = new THREE.Vector3(); o.k.kafa.getWorldPosition(p3); p3.y += 0.42;
      etiketKonum(balon, p3);
    }
    for (const e of ekstralar) { const p2 = new THREE.Vector3(); e.g.getWorldPosition(p2); p2.y = 0; p2.z += 0.75; etiketKonum(e.et, p2, true); }
    requestAnimationFrame(dongu);
  }

  // ---------- boyut ----------
  let ilkBoyut = false;
  function boyutla() {
    const w = kap.clientWidth, h = kap.clientHeight;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
    kamera.aspect = w / Math.max(1, h); kamera.updateProjectionMatrix();
    const yeniMobil = w < 700;
    if (yeniMobil !== mobil) { mobil = yeniMobil; yerlesim(); durumGuncelle(); hedefle(true); return; }
    hedefle(!ilkBoyut); ilkBoyut = true;
  }
  new ResizeObserver(boyutla).observe(kap);

  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  yerlesim();
  durumGuncelle();
  boyutla();
  kap.classList.add('hazir');
  document.documentElement.classList.add('ao3d');
  AO.calisSure = azHareket ? 0 : 2400;
  // sayfa doğrudan bir odayla açıldıysa (#cv gibi) içeri gir
  if (document.body.classList.contains('flow') && AO.cur()) { odayaGir(AO.cur()); const q = document.querySelector('#q h2'); if (q) { const list = document.querySelectorAll('.dots i'); sirayaKoy(() => { modYap('soru'); konus(`<small>${esc(odaRol())}</small>${esc(q.textContent)}`); }, 0); } }
  baslat();
}
