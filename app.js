/**
 * ============================================================================
 * PULSAR ACOUSTICS - MOTOR DE SONIFICACIÓN CÓSMICA CON TONE.JS
 * ============================================================================
 * 
 * Este script implementa:
 * 1. Carga y gestión de datos reales de pulsares (pulsarData.json).
 * 2. Cadena de audio modular con Tone.js (Filtros, Reverb, Sintetizadores y Analizador).
 * 3. Tres modos didácticos de sonificación para facilitar la decisión artística.
 * 4. Renderizado en Canvas del púlsar giratorio (Faro cósmico) y Osciloscopio en vivo.
 */

// --- 1. DATOS DE RESPALDO (Fallback por si se abre sin servidor web HTTP) ---
const FALLBACK_PULSARS = [
    {
        id: "psr-b0531-21",
        name: "PSR B0531+21",
        commonName: "Crab Pulsar (Púlsar del Cangrejo)",
        periodSeconds: 0.0331,
        frequencyHz: 30.21,
        distanceKpc: 2.0,
        constellation: "Taurus",
        musicalInterval: "32n"
    },
    {
        id: "psr-b0833-45",
        name: "PSR B0833-45",
        commonName: "Vela Pulsar (Púlsar de Vela)",
        periodSeconds: 0.0893,
        frequencyHz: 11.20,
        distanceKpc: 0.287,
        constellation: "Vela",
        musicalInterval: "16n"
    },
    {
        id: "psr-b1919-21",
        name: "PSR B1919+21",
        commonName: "El primer púlsar descubierto (LGM-1)",
        periodSeconds: 1.3373,
        frequencyHz: 0.747,
        distanceKpc: 0.7,
        constellation: "Vulpecula",
        musicalInterval: "4n"
    },
    {
        id: "psr-j1748-2446ad",
        name: "PSR J1748-2446ad",
        commonName: "Púlsar milisegundo ultrarrápido",
        periodSeconds: 0.001395,
        frequencyHz: 716.0,
        distanceKpc: 5.5,
        constellation: "Sagittarius"
    },
    {
        id: "psr-b1257-12",
        name: "PSR B1257+12",
        commonName: "Lich (Púlsar con el primer sistema exoplanetario)",
        periodSeconds: 0.0062185,
        frequencyHz: 160.82,
        distanceKpc: 0.710,
        constellation: "Virgo"
    },
    {
        id: "psr-j0737-3039a",
        name: "PSR J0737-3039A",
        commonName: "Sistema de doble púlsar (Pulsar A)",
        periodSeconds: 0.022699,
        frequencyHz: 44.05,
        distanceKpc: 1.15,
        constellation: "Puppis"
    }
];

// --- 2. ESTADO GLOBAL DE LA APLICACIÓN ---
const state = {
    pulsars: [],
    selectedPulsar: null,
    isPlaying: false,
    audioInitialized: false,
    mode: "radio", // 'radio' | 'drone' | 'musical'
    timeWarp: 1.0,
    isMuted: false,
    flashIntensity: 0,
    rotationAngle: 0,
    orbitTime: 0
};

// --- 3. REFERENCIAS AL DOM ---
const dom = {
    btnInitAudio: document.getElementById('btnInitAudio'),
    audioStatusPill: document.getElementById('audioStatusPill'),
    statusIndicator: document.getElementById('statusIndicator'),
    audioStatusText: document.getElementById('audioStatusText'),
    pulsarCardsContainer: document.getElementById('pulsarCardsContainer'),
    currentPulsarDisplay: document.getElementById('currentPulsarDisplay'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    playIcon: document.getElementById('playIcon'),
    pauseIcon: document.getElementById('pauseIcon'),
    playPauseText: document.getElementById('playPauseText'),
    btnMute: document.getElementById('btnMute'),
    muteIcon: document.getElementById('muteIcon'),
    speedSlider: document.getElementById('speedSlider'),
    speedValue: document.getElementById('speedValue'),
    reverbSlider: document.getElementById('reverbSlider'),
    reverbValue: document.getElementById('reverbValue'),
    filterSlider: document.getElementById('filterSlider'),
    filterValue: document.getElementById('filterValue'),
    resonanceSlider: document.getElementById('resonanceSlider'),
    resonanceValue: document.getElementById('resonanceValue'),
    hudPeriod: document.getElementById('hudPeriod'),
    hudFreq: document.getElementById('hudFreq'),
    hudRpm: document.getElementById('hudRpm'),
    hudRatio: document.getElementById('hudRatio'),
    warpPresetBtns: document.querySelectorAll('.btn-preset'),
    currentModeTag: document.getElementById('currentModeTag'),
    toneCodePreview: document.getElementById('toneCodePreview'),
    waveformStatus: document.getElementById('waveformStatus'),
    pulsarCanvas: document.getElementById('pulsarCanvas'),
    pulsarCountBadge: document.getElementById('pulsarCountBadge'),
    waveformCanvas: document.getElementById('waveformCanvas'),
    modeRadios: document.querySelectorAll('input[name="sonificationMode"]')
};

// --- 4. MOTOR DE AUDIO CON TONE.JS ---
let audioNodes = {
    masterVol: null,
    analyser: null,
    filter: null,
    reverb: null,
    noiseSynth: null,
    droneSynth: null,
    lfo: null,
    polySynth: null,
    scheduledEventId: null
};

/**
 * Inicializa la cadena de efectos y sintetizadores Tone.js.
 * Nota: Los navegadores exigen que esto se llame tras un gesto del usuario (click).
 */
async function initAudioEngine() {
    if (state.audioInitialized) return;

    try {
        await Tone.start();
        console.log("AudioContext desbloqueado y Tone.js iniciado");

        // Master Volume
        audioNodes.masterVol = new Tone.Volume(-6);

        // Analizador de forma de onda para el osciloscopio en tiempo real
        audioNodes.analyser = new Tone.Analyser("waveform", 256);

        // Filtro pasa-bajos (Simula la dispersión de radio en el medio interestelar)
        audioNodes.filter = new Tone.Filter({
            frequency: 2500,
            type: "lowpass",
            rolloff: -24,
            Q: 3.0
        });

        // Reverberación espacial cósmica (Espacio interestelar)
        audioNodes.reverb = new Tone.Reverb({
            decay: 3.5,
            preDelay: 0.05,
            wet: 0.45
        });

        // Conexión de la cadena principal de master:
        // [Synths] ➔ [Filter] ➔ [Reverb] ➔ [MasterVol] ➔ [Analyser] ➔ [Tone.Destination]
        audioNodes.filter.connect(audioNodes.reverb);
        audioNodes.reverb.connect(audioNodes.masterVol);
        audioNodes.masterVol.connect(audioNodes.analyser);
        audioNodes.analyser.toDestination();

        // -------------------------------------------------------------
        // Sintetizador 1: Modo Radioastronomía (Clics & Pulsos)
        // -------------------------------------------------------------
        audioNodes.noiseSynth = new Tone.NoiseSynth({
            noise: { type: "white" },
            envelope: {
                attack: 0.002,
                decay: 0.035,
                sustain: 0
            }
        }).connect(audioNodes.filter);

        // Sintetizador percusivo complementario para el pulso de baja frecuencia
        audioNodes.clickSynth = new Tone.MembraneSynth({
            pitchDecay: 0.01,
            octaves: 2,
            oscillator: { type: "sine" },
            envelope: {
                attack: 0.001,
                decay: 0.04,
                sustain: 0.01,
                release: 0.04
            }
        }).connect(audioNodes.filter);

        // -------------------------------------------------------------
        // Sintetizador 2: Modo Tono Continuo / Drone
        // -------------------------------------------------------------
        audioNodes.droneSynth = new Tone.Synth({
            oscillator: { type: "sawtooth8" },
            envelope: {
                attack: 0.1,
                decay: 0.2,
                sustain: 0.9,
                release: 0.5
            }
        }).connect(audioNodes.filter);

        // LFO para modular la amplitud al compás del período
        audioNodes.lfo = new Tone.LFO({
            frequency: 1,
            min: -30,
            max: 0
        });
        audioNodes.lfo.connect(audioNodes.droneSynth.volume);
        audioNodes.lfo.start();

        // -------------------------------------------------------------
        // Sintetizador 3: Modo Musical (Polifónico para acordes/escalas)
        // -------------------------------------------------------------
        audioNodes.polySynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "triangle" },
            envelope: {
                attack: 0.02,
                decay: 0.2,
                sustain: 0.2,
                release: 0.8
            }
        }).connect(audioNodes.filter);

        state.audioInitialized = true;
        updateAudioStatusUI(true);

        dom.btnPlayPause.disabled = false;
        dom.btnMute.disabled = false;

        updateToneCodePreview();
    } catch (err) {
        console.error("Error al inicializar Tone.js:", err);
    }
}

/**
 * Actualiza la UI que indica si el motor de audio está listo.
 */
function updateAudioStatusUI(active) {
    if (active) {
        dom.statusIndicator.classList.add('active');
        dom.audioStatusText.textContent = `Tone.js Activo (${Tone.context.sampleRate || 44100} Hz)`;
        dom.waveformStatus.classList.add('active');
        dom.waveformStatus.textContent = 'Canal Abierto';
        dom.btnInitAudio.innerHTML = `
            <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span>Audio Listo</span>
        `;
        dom.btnInitAudio.disabled = true;
    }
}

// --- 5. LOGICA DE REPRODUCCIÓN Y SONIFICACIÓN ---

/**
 * Inicia la reproducción del púlsar actualmente seleccionado.
 */
async function startSonification() {
    if (!state.audioInitialized) {
        await initAudioEngine();
    }

    if (!state.selectedPulsar) return;

    // Detener cualquier evento o transporte previo
    stopSonification(false);

    state.isPlaying = true;
    dom.btnPlayPause.classList.add('playing');
    dom.playIcon.classList.add('hidden');
    dom.pauseIcon.classList.remove('hidden');
    dom.playPauseText.textContent = "Detener Sonificación";
    dom.waveformStatus.textContent = `Emisión Activa: ${state.selectedPulsar.name}`;

    const pulsar = state.selectedPulsar;

    // Calcular período efectivo ajustado por el factor de velocidad (Time Warp)
    const effectivePeriod = pulsar.periodSeconds / state.timeWarp;
    const effectiveFreq = pulsar.frequencyHz * state.timeWarp;

    // Aplicar dispersión y reverb según la distancia en Kpc
    adaptDspToPulsar(pulsar);

    // Ajustar tempo de Tone.Transport
    // Un período T segundos equivale a (60 / T) BPM
    const calculatedBpm = Math.min(Math.max((60 / effectivePeriod), 30), 400);
    Tone.Transport.bpm.value = calculatedBpm;

    if (state.mode === "radio") {
        playRadioMode(effectivePeriod);
    } else if (state.mode === "drone") {
        playDroneMode(effectiveFreq, effectivePeriod);
    } else if (state.mode === "musical") {
        playMusicalMode(pulsar);
    }

    updateToneCodePreview();
}

/**
 * Detiene la reproducción de audio.
 */
function stopSonification(updateUI = true) {
    state.isPlaying = false;

    // Cancelar repeticiones y loops
    if (audioNodes.scheduledEventId !== null) {
        Tone.Transport.clear(audioNodes.scheduledEventId);
        audioNodes.scheduledEventId = null;
    }

    Tone.Transport.stop();
    Tone.Transport.cancel();

    // Detener notas de sintes continuos
    if (audioNodes.droneSynth) {
        audioNodes.droneSynth.triggerRelease();
    }
    if (audioNodes.polySynth) {
        audioNodes.polySynth.releaseAll();
    }

    if (updateUI) {
        dom.btnPlayPause.classList.remove('playing');
        dom.playIcon.classList.remove('hidden');
        dom.pauseIcon.classList.add('hidden');
        dom.playPauseText.textContent = "Reproducir Sonificación";
        dom.waveformStatus.textContent = state.audioInitialized ? "Canal en Reposo" : "Señal Inactiva";
    }
}

/**
 * MODO 1: Radioastronomía Clásica (Pulsos y clics percusivos)
 */
function playRadioMode(periodSeconds) {
    // Si el período es muy rápido (< 25 ms, como el milisegundo J1748),
    // disparar un evento por segundo con scheduleRepeat satura JS;
    // Tone.js maneja intervalos hasta ciertos límites, usando notación de tiempo.
    Tone.Transport.start();

    // Disparar pulso rítmico
    audioNodes.scheduledEventId = Tone.Transport.scheduleRepeat((time) => {
        // Clic de ruido blanco simulando el barrido por el haz del radiotelescopio
        audioNodes.noiseSynth.triggerAttack(time);
        
        // Pulso grave complementario
        audioNodes.clickSynth.triggerAttackRelease("C1", "64n", time);

        // Flash visual sincronizado
        triggerPulseFlash();
    }, periodSeconds);
}

/**
 * MODO 2: Tono Continuo / Drone Cósmico (Frecuencia real)
 */
function playDroneMode(freqHz, periodSeconds) {
    // En el espectro audible humano (20 Hz - 20,000 Hz):
    // Si la frecuencia es < 20 Hz (p. ej. LGM-1 a 0.74 Hz o Vela a 11.2 Hz),
    // transponemos por octavas armónicas audibles (e.g. x16 o x32) y usamos el LFO
    // a la frecuencia exacta de rotación para modular el volumen (tremolo).
    let audiblePitch = freqHz;
    let multiplier = 1;

    while (audiblePitch < 40) {
        audiblePitch *= 2;
        multiplier *= 2;
    }

    // Configurar LFO a la velocidad real de giro
    audioNodes.lfo.frequency.value = freqHz;

    // Disparar nota sostenida
    audioNodes.droneSynth.triggerAttack(audiblePitch);

    // Activar loop para destello visual
    Tone.Transport.start();
    audioNodes.scheduledEventId = Tone.Transport.scheduleRepeat(() => {
        triggerPulseFlash();
    }, periodSeconds);
}

function getDerivedMusicalInterval(periodSeconds) {
    if (periodSeconds >= 1.0) return "4n";
    if (periodSeconds >= 0.08) return "8n";
    if (periodSeconds >= 0.02) return "16n";
    return "32n";
}

/**
 * MODO 3: Intervalos Musicales y Escala Armónica
 */
function playMusicalMode(pulsar) {
    Tone.Transport.start();

    // Escala modal interestelar (Re Dórico: D3, E3, F3, G3, A3, B3, C4, D4)
    const cosmicScale = ["D3", "F3", "G3", "A3", "C4", "D4", "F4", "A4"];
    let step = 0;

    const interval = pulsar.musicalInterval || getDerivedMusicalInterval(pulsar.periodSeconds);

    audioNodes.scheduledEventId = Tone.Transport.scheduleRepeat((time) => {
        const note = cosmicScale[step % cosmicScale.length];
        audioNodes.polySynth.triggerAttackRelease(note, "16n", time, 0.7);
        step++;

        triggerPulseFlash();
    }, interval);
}

/**
 * Ajusta los parámetros de reverberación y filtro según los datos físicos del púlsar.
 */
function adaptDspToPulsar(pulsar) {
    if (!audioNodes.reverb || !audioNodes.filter) return;

    // Distancia (Kpc): Mayor distancia = mayor mezcla húmeda (wet) y decaimiento
    // Rango típico: 0.28 Kpc (Vela) a 5.5 Kpc (J1748)
    const normDistance = Math.min(Math.max((pulsar.distanceKpc / 6.0), 0.15), 0.95);
    audioNodes.reverb.wet.value = normDistance;
    dom.reverbSlider.value = normDistance.toFixed(2);
    dom.reverbValue.textContent = `${pulsar.distanceKpc} Kpc (${Math.round(normDistance * 100)}%)`;

    // Filtro de corte según la frecuencia del púlsar
    // Pulsares rápidos conservan armónicos más altos
    const baseCutoff = Math.min(Math.max(pulsar.frequencyHz * 30, 800), 7500);
    audioNodes.filter.frequency.value = baseCutoff;
    dom.filterSlider.value = Math.round(baseCutoff);
    dom.filterValue.textContent = `${Math.round(baseCutoff)} Hz`;
}

/**
 * Disparo del destello lumínico en el observatorio
 */
function triggerPulseFlash() {
    state.flashIntensity = 1.0;
}

// --- 6. GESTIÓN DE DATOS Y RENDERIZADO DE LA UI ---

/**
 * Carga los datos de los pulsares desde pulsarData.json
 */
async function loadPulsarData() {
    try {
        const response = await fetch('pulsarData.json');
        if (!response.ok) throw new Error("Respuesta no OK");
        state.pulsars = await response.json();
    } catch (e) {
        console.warn("Cargando desde fallback integrado (compatible con modo local sin servidor)", e);
        state.pulsars = FALLBACK_PULSARS;
    }

    if (dom.pulsarCountBadge) {
        dom.pulsarCountBadge.textContent = `${state.pulsars.length} Púlsares`;
    }

    renderPulsarCards();

    // Seleccionar por defecto el primer púlsar (Crab)
    if (state.pulsars.length > 0) {
        selectPulsar(state.pulsars[0]);
    }
}

/**
 * Genera las tarjetas interactivas de cada púlsar en el panel izquierdo.
 */
function renderPulsarCards() {
    dom.pulsarCardsContainer.innerHTML = '';

    state.pulsars.forEach((pulsar) => {
        const card = document.createElement('div');
        card.className = 'pulsar-card';
        card.id = `card-${pulsar.id}`;
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');

        card.innerHTML = `
            <div class="card-header-line">
                <span class="pulsar-name">${pulsar.name}</span>
                <span class="card-constellation">${pulsar.constellation}</span>
            </div>
            <div class="pulsar-common-name">${pulsar.commonName}</div>
            <div class="pulsar-metrics-grid">
                <div class="metric-item">
                    <span class="metric-label">Período</span>
                    <span class="metric-value metric-highlight">${pulsar.periodSeconds} s</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Frecuencia</span>
                    <span class="metric-value">${pulsar.frequencyHz} Hz</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Distancia</span>
                    <span class="metric-value">${pulsar.distanceKpc} Kpc</span>
                </div>
                <div class="metric-item">
                    <span class="metric-label">Velocidad</span>
                    <span class="metric-value">${Math.round((1 / pulsar.periodSeconds) * 60).toLocaleString()} RPM</span>
                </div>
            </div>
        `;

        card.addEventListener('click', () => selectPulsar(pulsar));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectPulsar(pulsar);
            }
        });

        dom.pulsarCardsContainer.appendChild(card);
    });
}

/**
 * Selecciona un púlsar, actualiza el HUD y relanza el sonido si estaba reproduciéndose.
 */
function selectPulsar(pulsar) {
    state.selectedPulsar = pulsar;

    // Actualizar tarjetas activas
    document.querySelectorAll('.pulsar-card').forEach(c => c.classList.remove('selected'));
    const activeCard = document.getElementById(`card-${pulsar.id}`);
    if (activeCard) {
        activeCard.classList.add('selected');
        activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    // Actualizar HUD del observatorio
    dom.currentPulsarDisplay.textContent = `${pulsar.name} (${pulsar.constellation})`;
    dom.hudPeriod.textContent = `${pulsar.periodSeconds} s`;
    dom.hudFreq.textContent = `${pulsar.frequencyHz} Hz`;

    const rpm = Math.round((1 / pulsar.periodSeconds) * 60);
    dom.hudRpm.textContent = `${rpm.toLocaleString()} rpm`;

    adaptDspToPulsar(pulsar);
    updateToneCodePreview();

    // Si ya estaba en reproducción, reiniciar con el nuevo púlsar
    if (state.isPlaying) {
        startSonification();
    }
}

/**
 * Actualiza el bloque de código didáctico que muestra qué está haciendo Tone.js.
 */
function updateToneCodePreview() {
    if (!state.selectedPulsar) return;
    const p = state.selectedPulsar;

    let snippet = "";
    if (state.mode === "radio") {
        snippet = `// MODO 1: RADIOASTRONOMÍA CLÁSICA
const synth = new Tone.NoiseSynth().connect(filter);
const interval = ${p.periodSeconds} / ${state.timeWarp}; // ${ (p.periodSeconds / state.timeWarp).toFixed(4) }s

Tone.Transport.scheduleRepeat((time) => {
    synth.triggerAttack(time);
}, interval);`;
    } else if (state.mode === "drone") {
        snippet = `// MODO 2: TONO CONTINUO / FRECUENCIA DIRECTA
const drone = new Tone.Synth({ oscillator: "sawtooth" });
const lfo = new Tone.LFO(${p.frequencyHz * state.timeWarp}, -30, 0);

lfo.connect(drone.volume);
drone.triggerAttack(${p.frequencyHz} * octava);`;
    } else if (state.mode === "musical") {
        const interval = p.musicalInterval || getDerivedMusicalInterval(p.periodSeconds);
        snippet = `// MODO 3: INTERVALOS & ESCALA ARMÓNICA
Tone.Transport.bpm.value = ${(60 / (p.periodSeconds / state.timeWarp)).toFixed(1)};
Tone.Transport.scheduleRepeat((time) => {
    polySynth.triggerAttackRelease(note, "16n", time);
}, "${interval}");`;
    }

    dom.toneCodePreview.innerHTML = `<code>${snippet}</code>`;
}

// --- 7. OBSERVATORIO VISUAL EN CANVAS ---
const pulsarCtx = dom.pulsarCanvas.getContext('2d');
const waveCtx = dom.waveformCanvas.getContext('2d');

// Partículas de fondo estelar relativas (0 a 1)
const stars = Array.from({ length: 60 }, () => ({
    x: Math.random(),
    y: Math.random(),
    radius: Math.random() * 1.4 + 0.6,
    alpha: Math.random() * 0.8 + 0.2
}));

let lastTimestamp = performance.now();

/**
 * Calcula un perfil visual único para cada púlsar basado en sus datos físicos
 * (frecuencia de rotación, distancia y particularidades astronómicas).
 */
function getPulsarVisualProfile(pulsar) {
    const logFreq = Math.log10(Math.max(pulsar.frequencyHz, 0.1));
    const freqNorm = Math.min(Math.max((logFreq + 0.2) / 3.2, 0), 1);
    const distNorm = Math.min(Math.max(pulsar.distanceKpc / 6.0, 0.05), 1);

    // Velocidad visual en escala logarítmica para que los 6 púlsares se distingan claramente
    // sin quedar recortados al mismo tope.
    const baseVisualSpeed = 1.2 + Math.pow(freqNorm, 1.15) * 16.8;

    // Paleta por defecto derivada de la energía (frecuencia)
    let profile = {
        freqNorm,
        distNorm,
        baseVisualSpeed,
        coreInner: '#ffffff',
        coreMid: '#a6f0ff',
        coreOuter: '#00d4ff',
        coreEdge: '#052345',
        beamInner: 'rgba(255, 255, 255, 0.95)',
        beamMid: 'rgba(0, 242, 254, 0.72)',
        beamOuter: 'rgba(138, 43, 226, 0.35)',
        beamFade: 'rgba(0, 242, 254, 0)',
        fieldColor: 'rgba(79, 172, 254, 0.28)',
        flashRGB: '0, 242, 254',
        flashAltRGB: '79, 172, 254',
        waveColor: '#00f2fe',
        waveGlow: 'rgba(0, 242, 254, 0.8)',
        coreRadius: 16 + (1 - freqNorm) * 6,
        beamLength: 132 + (1 - distNorm) * 32,
        beamSpread: 0.16 + freqNorm * 0.22,
        fieldCount: 3 + Math.round(freqNorm * 3),
        fieldScale: 1.0 - freqNorm * 0.28,
        trailSteps: Math.round(2 + freqNorm * 10),
        trailArc: 0.08 + freqNorm * 0.42,
        special: null,
        label: 'Púlsar Estándar'
    };

    const palettes = {
        'psr-b1919-21': {
            // LGM-1: faro de radio clásico, lento y nítido (ámbar/dorado)
            coreMid: '#ffe6a3',
            coreOuter: '#ffaa2b',
            coreEdge: '#3b1e00',
            beamMid: 'rgba(255, 196, 77, 0.78)',
            beamOuter: 'rgba(255, 115, 36, 0.34)',
            beamFade: 'rgba(255, 170, 43, 0)',
            fieldColor: 'rgba(255, 196, 77, 0.30)',
            flashRGB: '255, 196, 77',
            flashAltRGB: '255, 120, 40',
            waveColor: '#ffbe4f',
            waveGlow: 'rgba(255, 190, 79, 0.8)',
            coreRadius: 21,
            beamLength: 162,
            beamSpread: 0.13,
            fieldCount: 3,
            fieldScale: 1.15,
            trailSteps: 1,
            trailArc: 0.05,
            label: 'Radio Púlsar Lento'
        },
        'psr-b0833-45': {
            // Vela: cercano, joven y brillante (verde-agua / esmeralda cian)
            coreMid: '#b5ffe8',
            coreOuter: '#00e6a8',
            coreEdge: '#033329',
            beamMid: 'rgba(0, 230, 168, 0.76)',
            beamOuter: 'rgba(0, 168, 255, 0.36)',
            beamFade: 'rgba(0, 230, 168, 0)',
            fieldColor: 'rgba(0, 230, 168, 0.30)',
            flashRGB: '0, 230, 168',
            flashAltRGB: '0, 168, 255',
            waveColor: '#00e6a8',
            waveGlow: 'rgba(0, 230, 168, 0.8)',
            coreRadius: 19,
            beamLength: 158,
            beamSpread: 0.21,
            fieldCount: 4,
            fieldScale: 1.0,
            trailSteps: 4,
            trailArc: 0.16,
            label: 'Púlsar Joven (Vela)'
        },
        'psr-b0531-21': {
            // Crab: remanente de supernova energético (cian eléctrico + nebulosa)
            coreMid: '#a6f0ff',
            coreOuter: '#00c8ff',
            coreEdge: '#052345',
            beamMid: 'rgba(0, 224, 255, 0.82)',
            beamOuter: 'rgba(92, 118, 255, 0.42)',
            beamFade: 'rgba(0, 200, 255, 0)',
            fieldColor: 'rgba(79, 172, 254, 0.34)',
            flashRGB: '0, 224, 255',
            flashAltRGB: '92, 118, 255',
            waveColor: '#00e0ff',
            waveGlow: 'rgba(0, 224, 255, 0.8)',
            coreRadius: 18,
            beamLength: 152,
            beamSpread: 0.24,
            fieldCount: 5,
            fieldScale: 0.92,
            trailSteps: 6,
            trailArc: 0.24,
            special: 'nebula',
            label: 'Remanente de Supernova'
        },
        'psr-j0737-3039a': {
            // Sistema de doble púlsar (azul cobalto + compañera binaria)
            coreMid: '#c4d8ff',
            coreOuter: '#5b8cff',
            coreEdge: '#0e1b4d',
            beamMid: 'rgba(91, 140, 255, 0.80)',
            beamOuter: 'rgba(255, 92, 173, 0.38)',
            beamFade: 'rgba(91, 140, 255, 0)',
            fieldColor: 'rgba(130, 165, 255, 0.32)',
            flashRGB: '91, 140, 255',
            flashAltRGB: '255, 92, 173',
            waveColor: '#739eff',
            waveGlow: 'rgba(115, 158, 255, 0.8)',
            coreRadius: 15,
            beamLength: 140,
            beamSpread: 0.22,
            fieldCount: 4,
            fieldScale: 0.85,
            trailSteps: 7,
            trailArc: 0.28,
            special: 'binary',
            label: 'Sistema Binario'
        },
        'psr-b1257-12': {
            // Lich: púlsar milisegundo con sistema exoplanetario (violeta/amatista + 3 órbitas)
            coreMid: '#f0c4ff',
            coreOuter: '#c44dff',
            coreEdge: '#2b0947',
            beamMid: 'rgba(196, 77, 255, 0.78)',
            beamOuter: 'rgba(0, 242, 254, 0.34)',
            beamFade: 'rgba(196, 77, 255, 0)',
            fieldColor: 'rgba(196, 110, 255, 0.30)',
            flashRGB: '196, 77, 255',
            flashAltRGB: '120, 210, 255',
            waveColor: '#d070ff',
            waveGlow: 'rgba(208, 112, 255, 0.8)',
            coreRadius: 14,
            beamLength: 136,
            beamSpread: 0.29,
            fieldCount: 4,
            fieldScale: 0.76,
            trailSteps: 10,
            trailArc: 0.42,
            special: 'exoplanets',
            label: 'Con Exoplanetas'
        },
        'psr-j1748-2446ad': {
            // El más rápido conocido (716 Hz): magenta-blanco incandescente + estela extrema
            coreMid: '#ffd6ee',
            coreOuter: '#ff3b9a',
            coreEdge: '#400525',
            beamMid: 'rgba(255, 77, 166, 0.82)',
            beamOuter: 'rgba(138, 43, 226, 0.44)',
            beamFade: 'rgba(255, 59, 154, 0)',
            fieldColor: 'rgba(255, 110, 190, 0.34)',
            flashRGB: '255, 77, 166',
            flashAltRGB: '255, 220, 240',
            waveColor: '#ff5cad',
            waveGlow: 'rgba(255, 92, 173, 0.85)',
            coreRadius: 12,
            beamLength: 155,
            beamSpread: 0.36,
            fieldCount: 6,
            fieldScale: 0.68,
            trailSteps: 14,
            trailArc: 0.62,
            special: 'millisecond',
            label: 'Milisegundo Ultrarrápido'
        }
    };

    if (palettes[pulsar.id]) {
        profile = { ...profile, ...palettes[pulsar.id] };
    }

    return profile;
}

/**
 * Sincroniza la resolución interna del canvas con su tamaño real renderizado en pantalla (DPR)
 */
function syncCanvasResolutions() {
    const pRect = dom.pulsarCanvas.getBoundingClientRect();
    if (pRect.width > 0 && pRect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(pRect.width * dpr);
        const h = Math.round(pRect.height * dpr);
        if (dom.pulsarCanvas.width !== w || dom.pulsarCanvas.height !== h) {
            dom.pulsarCanvas.width = w;
            dom.pulsarCanvas.height = h;
        }
    }
    const wRect = dom.waveformCanvas.getBoundingClientRect();
    if (wRect.width > 0 && wRect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(wRect.width * dpr);
        const h = Math.round(wRect.height * dpr);
        if (dom.waveformCanvas.width !== w || dom.waveformCanvas.height !== h) {
            dom.waveformCanvas.width = w;
            dom.waveformCanvas.height = h;
        }
    }
}

/**
 * Ciclo de renderizado de la estrella de neutrones y el osciloscopio
 */
function animationLoop(timestamp) {
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
    lastTimestamp = timestamp;

    syncCanvasResolutions();
    renderObservatory(dt);
    renderWaveform();

    requestAnimationFrame(animationLoop);
}

/**
 * Dibuja la estrella de neutrones, sus conos de radiación y rasgos propios de cada púlsar
 */
function renderObservatory(dt) {
    const width = dom.pulsarCanvas.width;
    const height = dom.pulsarCanvas.height;
    if (width === 0 || height === 0) return;

    const centerX = width / 2;
    const centerY = height / 2;
    const scale = Math.min(width, height) / 320;

    pulsarCtx.clearRect(0, 0, width, height);

    // 1. Estrellas de fondo relativas
    stars.forEach(star => {
        pulsarCtx.beginPath();
        pulsarCtx.arc(star.x * width, star.y * height, star.radius * Math.max(scale, 0.8), 0, Math.PI * 2);
        pulsarCtx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
        pulsarCtx.fill();
    });

    if (!state.selectedPulsar) return;

    const profile = getPulsarVisualProfile(state.selectedPulsar);

    // 2. Velocidad visual diferenciada en escala logarítmica y modulada por Time Warp
    const warpFactor = Math.pow(Math.max(state.timeWarp, 0.01), 0.55);
    const visualSpeed = profile.baseVisualSpeed * warpFactor;
    state.rotationAngle += visualSpeed * dt;
    state.orbitTime += dt * (0.5 + 0.5 * warpFactor);

    // 3. Destello de pulso (Flash cósmico)
    if (state.flashIntensity > 0.01) {
        state.flashIntensity = Math.max(0, state.flashIntensity - dt * 3.5);
        const grad = pulsarCtx.createRadialGradient(centerX, centerY, 5 * scale, centerX, centerY, 220 * scale);
        grad.addColorStop(0, `rgba(${profile.flashRGB}, ${state.flashIntensity * 0.52})`);
        grad.addColorStop(0.5, `rgba(${profile.flashAltRGB}, ${state.flashIntensity * 0.22})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        pulsarCtx.fillStyle = grad;
        pulsarCtx.fillRect(0, 0, width, height);
    }

    pulsarCtx.save();
    pulsarCtx.translate(centerX, centerY);

    // 3b. Rasgos astrofísicos de fondo específicos
    if (profile.special === 'nebula') {
        const nebGrad = pulsarCtx.createRadialGradient(0, 0, 18 * scale, 0, 0, 130 * scale);
        nebGrad.addColorStop(0, 'rgba(0, 210, 255, 0.16)');
        nebGrad.addColorStop(0.45, 'rgba(85, 110, 255, 0.10)');
        nebGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        pulsarCtx.fillStyle = nebGrad;
        pulsarCtx.beginPath();
        pulsarCtx.arc(0, 0, 130 * scale, 0, Math.PI * 2);
        pulsarCtx.fill();

        // Filamentos sutiles de nebulosa en expansión
        pulsarCtx.strokeStyle = 'rgba(110, 220, 255, 0.18)';
        pulsarCtx.lineWidth = Math.max(1.2 * scale, 1);
        for (let i = 0; i < 3; i++) {
            const pulseR = ((state.orbitTime * 18 + i * 38) % 114 + 28) * scale;
            const alpha = Math.max(0, 0.24 - pulseR / (155 * scale) * 0.24);
            pulsarCtx.strokeStyle = `rgba(0, 224, 255, ${alpha.toFixed(3)})`;
            pulsarCtx.beginPath();
            pulsarCtx.arc(0, 0, pulseR, 0, Math.PI * 2);
            pulsarCtx.stroke();
        }
    } else if (profile.special === 'millisecond') {
        // Anillo de energía de altísima frecuencia (disco de acreción tenue)
        pulsarCtx.strokeStyle = 'rgba(255, 77, 166, 0.22)';
        pulsarCtx.lineWidth = Math.max(2 * scale, 1.5);
        pulsarCtx.beginPath();
        pulsarCtx.ellipse(0, 0, 96 * scale, 32 * scale, -0.22, 0, Math.PI * 2);
        pulsarCtx.stroke();
        pulsarCtx.strokeStyle = 'rgba(255, 190, 225, 0.15)';
        pulsarCtx.lineWidth = Math.max(1 * scale, 1);
        pulsarCtx.beginPath();
        pulsarCtx.ellipse(0, 0, 118 * scale, 40 * scale, -0.22, 0, Math.PI * 2);
        pulsarCtx.stroke();
    }

    // 4. Conos de Radiación (con estela de velocidad proporcional al púlsar)
    const beamLength = profile.beamLength * scale;
    const beamSpread = profile.beamSpread;
    const angle = state.rotationAngle;
    const dynamicTrailArc = profile.trailArc * Math.min(Math.max(warpFactor, 0.25), 1.3);

    // Estela de barrido (motion trail)
    for (let s = profile.trailSteps; s >= 1; s--) {
        const frac = s / (profile.trailSteps + 1);
        const trailAngleOffset = -dynamicTrailArc * frac;
        const trailAlpha = (1 - frac) * 0.22;

        [angle + trailAngleOffset, angle + Math.PI + trailAngleOffset].forEach(currentA => {
            pulsarCtx.save();
            pulsarCtx.rotate(currentA);
            pulsarCtx.globalAlpha = trailAlpha;

            const tGrad = pulsarCtx.createLinearGradient(0, 0, beamLength * 0.92, 0);
            tGrad.addColorStop(0, profile.beamMid);
            tGrad.addColorStop(0.65, profile.beamOuter);
            tGrad.addColorStop(1, profile.beamFade);

            pulsarCtx.beginPath();
            pulsarCtx.moveTo(0, 0);
            pulsarCtx.lineTo(beamLength * 0.92, -Math.tan(beamSpread) * beamLength * 0.92);
            pulsarCtx.lineTo(beamLength * 0.92, Math.tan(beamSpread) * beamLength * 0.92);
            pulsarCtx.closePath();
            pulsarCtx.fillStyle = tGrad;
            pulsarCtx.fill();
            pulsarCtx.restore();
        });
    }

    // Haz principal
    [angle, angle + Math.PI].forEach(currentA => {
        pulsarCtx.save();
        pulsarCtx.rotate(currentA);

        const beamGrad = pulsarCtx.createLinearGradient(0, 0, beamLength, 0);
        beamGrad.addColorStop(0, profile.beamInner);
        beamGrad.addColorStop(0.3, profile.beamMid);
        beamGrad.addColorStop(0.7, profile.beamOuter);
        beamGrad.addColorStop(1, profile.beamFade);

        pulsarCtx.beginPath();
        pulsarCtx.moveTo(0, 0);
        pulsarCtx.lineTo(beamLength, -Math.tan(beamSpread) * beamLength);
        pulsarCtx.lineTo(beamLength, Math.tan(beamSpread) * beamLength);
        pulsarCtx.closePath();
        pulsarCtx.fillStyle = beamGrad;
        pulsarCtx.fill();

        pulsarCtx.restore();
    });

    // 5. Líneas de Campo Magnético Dipolar (densidad y escala propias)
    pulsarCtx.strokeStyle = profile.fieldColor;
    pulsarCtx.lineWidth = Math.max(1 * scale, 1);
    const loopSpacing = (16 * profile.fieldScale) * scale;
    const startR = (24 * profile.fieldScale) * scale;
    for (let i = 0; i < profile.fieldCount; i++) {
        const r = startR + i * loopSpacing;
        pulsarCtx.beginPath();
        pulsarCtx.ellipse(0, 0, r * 1.5, r * 0.58, angle + Math.PI / 2, 0, Math.PI * 2);
        pulsarCtx.stroke();
    }

    // 5b. Sistemas especiales en órbita (Lich exoplanetas / Doble púlsar binario)
    if (profile.special === 'exoplanets') {
        const planets = [
            { rx: 68, ry: 22, speed: 1.4, size: 3.0, color: '#7ce8ff' },
            { rx: 98, ry: 31, speed: 0.9, size: 4.5, color: '#f3a6ff' },
            { rx: 128, ry: 41, speed: 0.58, size: 4.0, color: '#ffd180' }
        ];
        planets.forEach((pl, idx) => {
            pulsarCtx.save();
            pulsarCtx.rotate(-0.18);
            pulsarCtx.strokeStyle = 'rgba(220, 175, 255, 0.24)';
            pulsarCtx.lineWidth = Math.max(0.9 * scale, 0.8);
            pulsarCtx.beginPath();
            pulsarCtx.ellipse(0, 0, pl.rx * scale, pl.ry * scale, 0, 0, Math.PI * 2);
            pulsarCtx.stroke();

            const theta = state.orbitTime * pl.speed + idx * 2.1;
            const px = Math.cos(theta) * pl.rx * scale;
            const py = Math.sin(theta) * pl.ry * scale;
            pulsarCtx.beginPath();
            pulsarCtx.arc(px, py, pl.size * scale, 0, Math.PI * 2);
            pulsarCtx.fillStyle = pl.color;
            pulsarCtx.shadowColor = pl.color;
            pulsarCtx.shadowBlur = 8 * scale;
            pulsarCtx.fill();
            pulsarCtx.shadowBlur = 0;
            pulsarCtx.restore();
        });
    } else if (profile.special === 'binary') {
        pulsarCtx.save();
        pulsarCtx.rotate(0.28);
        pulsarCtx.strokeStyle = 'rgba(255, 130, 195, 0.28)';
        pulsarCtx.setLineDash([4 * scale, 4 * scale]);
        pulsarCtx.lineWidth = Math.max(1 * scale, 1);
        pulsarCtx.beginPath();
        pulsarCtx.ellipse(0, 0, 108 * scale, 38 * scale, 0, 0, Math.PI * 2);
        pulsarCtx.stroke();
        pulsarCtx.setLineDash([]);

        const theta = state.orbitTime * 1.15;
        const bx = Math.cos(theta) * 108 * scale;
        const by = Math.sin(theta) * 38 * scale;

        // Púlsar B compañero
        pulsarCtx.save();
        pulsarCtx.translate(bx, by);
        const compAngle = state.rotationAngle * 0.22;
        [compAngle, compAngle + Math.PI].forEach(ca => {
            pulsarCtx.save();
            pulsarCtx.rotate(ca);
            const cBeam = pulsarCtx.createLinearGradient(0, 0, 34 * scale, 0);
            cBeam.addColorStop(0, 'rgba(255, 220, 240, 0.8)');
            cBeam.addColorStop(1, 'rgba(255, 92, 173, 0)');
            pulsarCtx.beginPath();
            pulsarCtx.moveTo(0, 0);
            pulsarCtx.lineTo(34 * scale, -5 * scale);
            pulsarCtx.lineTo(34 * scale, 5 * scale);
            pulsarCtx.closePath();
            pulsarCtx.fillStyle = cBeam;
            pulsarCtx.fill();
            pulsarCtx.restore();
        });
        pulsarCtx.beginPath();
        pulsarCtx.arc(0, 0, 7 * scale, 0, Math.PI * 2);
        pulsarCtx.fillStyle = '#ff85c2';
        pulsarCtx.shadowColor = '#ff5cad';
        pulsarCtx.shadowBlur = 12 * scale;
        pulsarCtx.fill();
        pulsarCtx.shadowBlur = 0;
        pulsarCtx.restore();
        pulsarCtx.restore();
    }

    // 6. Núcleo de la Estrella de Neutrones (tamaño y color propios)
    const coreRadius = Math.max(profile.coreRadius * scale, 10);
    const coreGrad = pulsarCtx.createRadialGradient(0, 0, 2, 0, 0, coreRadius);
    coreGrad.addColorStop(0, profile.coreInner);
    coreGrad.addColorStop(0.4, profile.coreMid);
    coreGrad.addColorStop(0.8, profile.coreOuter);
    coreGrad.addColorStop(1, profile.coreEdge);

    pulsarCtx.beginPath();
    pulsarCtx.arc(0, 0, coreRadius, 0, Math.PI * 2);
    pulsarCtx.fillStyle = coreGrad;
    pulsarCtx.shadowColor = profile.coreOuter;
    pulsarCtx.shadowBlur = 22 * scale;
    pulsarCtx.fill();
    pulsarCtx.shadowBlur = 0;

    pulsarCtx.restore();

    // 7. Etiqueta discreta del perfil visual en la esquina superior izquierda del canvas
    pulsarCtx.save();
    pulsarCtx.font = `${Math.round(11 * Math.max(scale, 0.85))}px "JetBrains Mono", monospace`;
    pulsarCtx.fillStyle = profile.waveColor;
    pulsarCtx.globalAlpha = 0.88;
    pulsarCtx.fillText(`● ${profile.label.toUpperCase()}`, 14 * Math.max(scale, 0.9), 22 * Math.max(scale, 0.9));
    pulsarCtx.restore();
}

/**
 * Renderiza el osciloscopio en vivo a partir de Tone.Analyser
 */
function renderWaveform() {
    const width = dom.waveformCanvas.width;
    const height = dom.waveformCanvas.height;
    const profile = state.selectedPulsar ? getPulsarVisualProfile(state.selectedPulsar) : null;
    const strokeColor = profile ? profile.waveColor : '#00f2fe';
    const glowColor = profile ? profile.waveGlow : 'rgba(0, 242, 254, 0.8)';

    waveCtx.fillStyle = 'rgba(5, 7, 13, 0.4)';
    waveCtx.fillRect(0, 0, width, height);

    // Eje central de referencia
    waveCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    waveCtx.lineWidth = 1;
    waveCtx.beginPath();
    waveCtx.moveTo(0, height / 2);
    waveCtx.lineTo(width, height / 2);
    waveCtx.stroke();

    if (!audioNodes.analyser || !state.isPlaying) {
        // Línea plana en reposo con brillo tenue del púlsar activo
        waveCtx.save();
        waveCtx.strokeStyle = strokeColor;
        waveCtx.globalAlpha = 0.28;
        waveCtx.beginPath();
        waveCtx.moveTo(0, height / 2);
        waveCtx.lineTo(width, height / 2);
        waveCtx.stroke();
        waveCtx.restore();
        return;
    }

    const values = audioNodes.analyser.getValue();
    waveCtx.beginPath();
    waveCtx.lineWidth = 2;
    waveCtx.strokeStyle = strokeColor;
    waveCtx.shadowColor = glowColor;
    waveCtx.shadowBlur = 8;

    const sliceWidth = width / values.length;
    let x = 0;

    for (let i = 0; i < values.length; i++) {
        // Los valores de waveform oscilan entre -1 y 1
        const v = values[i];
        const y = (v + 1) * (height / 2);

        if (i === 0) {
            waveCtx.moveTo(x, y);
        } else {
            waveCtx.lineTo(x, y);
        }

        x += sliceWidth;
    }

    waveCtx.stroke();
    waveCtx.shadowBlur = 0; // reset
}

// --- 8. CONFIGURACIÓN DE EVENT LISTENERS ---
function setupEventListeners() {
    // Botón Activar Audio Tone.js
    dom.btnInitAudio.addEventListener('click', async () => {
        await initAudioEngine();
    });

    // Play / Pause
    dom.btnPlayPause.addEventListener('click', async () => {
        if (!state.audioInitialized) {
            await initAudioEngine();
        }

        if (state.isPlaying) {
            stopSonification(true);
        } else {
            startSonification();
        }
    });

    // Mute
    dom.btnMute.addEventListener('click', () => {
        if (!audioNodes.masterVol) return;
        state.isMuted = !state.isMuted;
        audioNodes.masterVol.mute = state.isMuted;
        dom.muteIcon.textContent = state.isMuted ? '🔇' : '🔊';
        dom.btnMute.title = state.isMuted ? 'Reanudar Audio' : 'Silenciar';
    });

    // Time Warp Slider
    const applyTimeWarp = (value) => {
        state.timeWarp = parseFloat(value);
        dom.speedSlider.value = state.timeWarp;
        const label = Math.abs(state.timeWarp - 1.0) < 0.005 ? `${state.timeWarp.toFixed(1)}x (Real)` : `${state.timeWarp.toFixed(2)}x`;
        dom.speedValue.textContent = label;
        if (dom.hudRatio) {
            dom.hudRatio.textContent = `${state.timeWarp >= 1 ? state.timeWarp.toFixed(1) : state.timeWarp.toFixed(2)}x`;
        }
        dom.warpPresetBtns.forEach(btn => {
            const btnVal = parseFloat(btn.dataset.speed);
            btn.classList.toggle('active', Math.abs(btnVal - state.timeWarp) < 0.005);
        });

        if (state.isPlaying) {
            startSonification();
        } else {
            updateToneCodePreview();
        }
    };

    dom.speedSlider.addEventListener('input', (e) => {
        applyTimeWarp(e.target.value);
    });

    dom.warpPresetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            applyTimeWarp(btn.dataset.speed);
        });
    });

    // Selector de Modo de Sonificación
    dom.modeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) {
                state.mode = e.target.value;

                // Actualizar estilos activos
                document.querySelectorAll('.mode-option').forEach(opt => opt.classList.remove('active'));
                e.target.closest('.mode-option').classList.add('active');

                const modeLabels = {
                    radio: "Modo: Radioastronómico",
                    drone: "Modo: Tono Continuo",
                    musical: "Modo: Armónico / Escala"
                };
                dom.currentModeTag.textContent = modeLabels[state.mode] || "Modo Activo";

                if (state.isPlaying) {
                    startSonification();
                } else {
                    updateToneCodePreview();
                }
            }
        });
    });

    // Sliders de Modulación DSP
    dom.reverbSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (audioNodes.reverb) {
            audioNodes.reverb.wet.value = val;
        }
        dom.reverbValue.textContent = `${Math.round(val * 100)}% Wet`;
    });

    dom.filterSlider.addEventListener('input', (e) => {
        const freq = parseFloat(e.target.value);
        if (audioNodes.filter) {
            audioNodes.filter.frequency.value = freq;
        }
        dom.filterValue.textContent = `${Math.round(freq)} Hz`;
    });

    dom.resonanceSlider.addEventListener('input', (e) => {
        const q = parseFloat(e.target.value);
        if (audioNodes.filter) {
            audioNodes.filter.Q.value = q;
        }
        dom.resonanceValue.textContent = `${q.toFixed(1)} Q`;
    });

    // Permitir scroll suave con la rueda del ratón en cualquier punto del panel de catálogo
    const catalogPanel = document.querySelector('.catalog-panel');
    if (catalogPanel && dom.pulsarCardsContainer) {
        catalogPanel.addEventListener('wheel', (e) => {
            dom.pulsarCardsContainer.scrollTop += e.deltaY;
        }, { passive: true });
    }
}

// --- 9. INICIALIZACIÓN GLOBAL ---
document.addEventListener('DOMContentLoaded', () => {
    loadPulsarData();
    setupEventListeners();
    requestAnimationFrame(animationLoop);
    console.log("Laboratorio de Sonificación de Pulsares listo.");
});
