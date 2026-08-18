/**
 * SYNTHIA - Procedural Ambient Soundscape Orchestrator
 * Web Audio Engine + Real-Time Node.js API Integration
 */

class SynthiaEngine {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.masterGainNode = null;
    this.analyser = null;
    
    // Audio nodes
    this.primaryOsc = null;
    this.subOsc = null;
    this.noiseNode = null;
    this.noiseGain = null;
    this.biquadFilter = null;
    this.delayNode = null;
    this.feedbackGain = null;
    this.lfoOsc = null;
    this.lfoGain = null;
    
    // Engine State Parameters
    this.params = {
      waveType: 'sine',
      baseFreq: 110,
      masterVolume: 0.65,
      cutoffFreq: 550,
      lfoSpeed: 0.5,
      echoFeedback: 0.45,
      noiseLevel: 0.08
    };
    
    // Visualizer state
    this.visualizerMode = 'spectrum'; // 'spectrum' | 'waveform' | 'particles'
    this.particles = [];
    this.driftAngle = 0;
    this.lastFrameTime = performance.now();
    this.fps = 60;
    
    // Local Presets Fallback in case network API is offline
    this.cachedPresets = [
      {
        id: 'cyber-drift',
        name: 'Cyber Drift Continuum',
        mood: 'Neon deep space traversal',
        wave: 'sine',
        freq: 110,
        filter: 480,
        feedback: 0.55,
        lfo: 0.25,
        likes: 128
      },
      {
        id: 'quantum-resonance',
        name: 'Quantum Resonance 432',
        mood: 'Deep meditation harmonic',
        wave: 'triangle',
        freq: 216,
        filter: 820,
        feedback: 0.40,
        lfo: 0.8,
        likes: 94
      },
      {
        id: 'solar-aurora',
        name: 'Solar Aurora Borealis',
        mood: 'Atmospheric high energy shimmer',
        wave: 'sawtooth',
        freq: 73.4,
        filter: 1250,
        feedback: 0.65,
        lfo: 2.2,
        likes: 215
      }
    ];
  }

  initAudio() {
    if (this.ctx) return;
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    // Master Gain
    this.masterGainNode = this.ctx.createGain();
    this.masterGainNode.gain.setValueAtTime(this.params.masterVolume, this.ctx.currentTime);
    
    // Analyser
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.82;
    
    // Filter (Lowpass Biquad)
    this.biquadFilter = this.ctx.createBiquadFilter();
    this.biquadFilter.type = 'lowpass';
    this.biquadFilter.frequency.setValueAtTime(this.params.cutoffFreq, this.ctx.currentTime);
    this.biquadFilter.Q.setValueAtTime(4.2, this.ctx.currentTime);
    
    // Delay + Feedback Echo Network
    this.delayNode = this.ctx.createDelay();
    this.delayNode.delayTime.setValueAtTime(0.38, this.ctx.currentTime);
    
    this.feedbackGain = this.ctx.createGain();
    this.feedbackGain.gain.setValueAtTime(this.params.echoFeedback, this.ctx.currentTime);
    
    // LFO (Low Frequency Modulation for Filter)
    this.lfoOsc = this.ctx.createOscillator();
    this.lfoGain = this.ctx.createGain();
    this.lfoOsc.frequency.setValueAtTime(this.params.lfoSpeed, this.ctx.currentTime);
    this.lfoGain.gain.setValueAtTime(220, this.ctx.currentTime); // LFO depth
    this.lfoOsc.connect(this.lfoGain);
    this.lfoGain.connect(this.biquadFilter.frequency);
    this.lfoOsc.start();
    
    // Procedural Pink/White Noise Texture Generator
    this.createAtmosphericNoise();
    
    // Feedback loop routing
    this.delayNode.connect(this.feedbackGain);
    this.feedbackGain.connect(this.delayNode);
    
    // Connect filter to main chain & delay loop
    this.biquadFilter.connect(this.masterGainNode);
    this.biquadFilter.connect(this.delayNode);
    this.delayNode.connect(this.masterGainNode);
    
    // Final Master to Output & Analyser
    this.masterGainNode.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    
    // Update UI telemetry sample rate
    const srElem = document.getElementById('metric-sr');
    if (srElem) srElem.textContent = `${Math.round(this.ctx.sampleRate / 1000)}kHz`;
  }

  createAtmosphericNoise() {
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    
    // Pink noise filtering calculation
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      output[i] = (b0 + b1 + b2 + white * 0.5362) * 0.11;
    }
    
    this.noiseNode = this.ctx.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;
    
    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.setValueAtTime(this.params.noiseLevel, this.ctx.currentTime);
    
    this.noiseNode.connect(this.noiseGain);
    this.noiseGain.connect(this.biquadFilter);
    this.noiseNode.start();
  }

  startSoundscape() {
    if (!this.ctx) {
      this.initAudio();
    }
    
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    
    if (this.isPlaying) return;
    
    // Create Main Oscillators
    this.primaryOsc = this.ctx.createOscillator();
    this.primaryOsc.type = this.params.waveType;
    this.primaryOsc.frequency.setValueAtTime(this.params.baseFreq, this.ctx.currentTime);
    
    // Sub octave drone for heavy cinematic warmth
    this.subOsc = this.ctx.createOscillator();
    this.subOsc.type = 'sine';
    this.subOsc.frequency.setValueAtTime(this.params.baseFreq * 0.5, this.ctx.currentTime);
    
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    
    this.primaryOsc.connect(this.biquadFilter);
    this.subOsc.connect(subGain);
    subGain.connect(this.biquadFilter);
    
    this.primaryOsc.start();
    this.subOsc.start();
    
    this.isPlaying = true;
    this.updateActiveRoutingNodes(true);
  }

  stopSoundscape() {
    if (!this.isPlaying) return;
    
    if (this.primaryOsc) {
      try { this.primaryOsc.stop(); this.primaryOsc.disconnect(); } catch (e) {}
      this.primaryOsc = null;
    }
    if (this.subOsc) {
      try { this.subOsc.stop(); this.subOsc.disconnect(); } catch (e) {}
      this.subOsc = null;
    }
    
    this.isPlaying = false;
    this.updateActiveRoutingNodes(false);
  }

  // Play interactive melodic pad note without interrupting ambient drone
  playNote(frequency, duration = 1.2) {
    if (!this.ctx) this.initAudio();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    
    const osc = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    
    osc.type = this.params.waveType === 'sawtooth' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(frequency, this.ctx.currentTime);
    
    // Stereo pan randomized drift
    if (panner) {
      panner.pan.setValueAtTime((Math.random() * 1.6) - 0.8, this.ctx.currentTime);
    }
    
    // ADSR Envelope
    const now = this.ctx.currentTime;
    noteGain.gain.setValueAtTime(0, now);
    noteGain.gain.linearRampToValueAtTime(0.45, now + 0.08); // Attack
    noteGain.gain.exponentialRampToValueAtTime(0.001, now + duration); // Decay
    
    if (panner) {
      osc.connect(panner);
      panner.connect(noteGain);
    } else {
      osc.connect(noteGain);
    }
    
    noteGain.connect(this.biquadFilter);
    
    osc.start(now);
    osc.stop(now + duration);
    
    // Particle visual burst
    this.spawnParticleBurst(window.innerWidth * 0.5, window.innerHeight * 0.4, frequency);
  }

  setWaveType(type) {
    this.params.waveType = type;
    if (this.primaryOsc) {
      this.primaryOsc.type = type;
    }
  }

  setBaseFreq(val) {
    this.params.baseFreq = parseFloat(val);
    if (this.primaryOsc) {
      this.primaryOsc.frequency.setTargetAtTime(this.params.baseFreq, this.ctx.currentTime, 0.05);
    }
    if (this.subOsc) {
      this.subOsc.frequency.setTargetAtTime(this.params.baseFreq * 0.5, this.ctx.currentTime, 0.05);
    }
  }

  setMasterVolume(val) {
    this.params.masterVolume = parseFloat(val);
    if (this.masterGainNode) {
      this.masterGainNode.gain.setTargetAtTime(this.params.masterVolume, this.ctx.currentTime, 0.04);
    }
  }

  setCutoffFreq(val) {
    this.params.cutoffFreq = parseFloat(val);
    if (this.biquadFilter) {
      this.biquadFilter.frequency.setTargetAtTime(this.params.cutoffFreq, this.ctx.currentTime, 0.05);
    }
  }

  setLfoSpeed(val) {
    this.params.lfoSpeed = parseFloat(val);
    if (this.lfoOsc) {
      this.lfoOsc.frequency.setTargetAtTime(this.params.lfoSpeed, this.ctx.currentTime, 0.05);
    }
  }

  setEchoFeedback(val) {
    this.params.echoFeedback = parseFloat(val);
    if (this.feedbackGain) {
      this.feedbackGain.gain.setTargetAtTime(this.params.echoFeedback, this.ctx.currentTime, 0.05);
    }
  }

  updateActiveRoutingNodes(isActive) {
    const nodeOsc = document.getElementById('node-osc');
    const nodeFilter = document.getElementById('node-filter');
    const nodeDelay = document.getElementById('node-delay');
    const nodeGain = document.getElementById('node-gain');
    
    if (nodeOsc) nodeOsc.classList.toggle('active', isActive);
    if (nodeFilter) nodeFilter.classList.toggle('active', isActive);
    if (nodeDelay) nodeDelay.classList.toggle('active', isActive);
    if (nodeGain) nodeGain.classList.toggle('active', isActive);
  }

  spawnParticleBurst(x, y, freq) {
    const count = 16;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1.5;
      this.particles.push({
        x: x || 300,
        y: y || 200,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 3.5 + 1.5,
        hue: (freq % 360) || 185,
        alpha: 1,
        decay: Math.random() * 0.02 + 0.015
      });
    }
  }
}

// UI & Visualizer Integration
document.addEventListener('DOMContentLoaded', () => {
  const engine = new SynthiaEngine();
  
  // Visualizer Canvas Setup
  const canvas = document.getElementById('visualizer-canvas');
  const ctx = canvas.getContext('2d');
  
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio || 800;
    canvas.height = rect.height * window.devicePixelRatio || 400;
  }
  
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  
  // Visualizer Animation Loop (60 FPS)
  const dataArray = new Uint8Array(256);
  const timeDomainArray = new Uint8Array(256);
  
  function renderVisualizer(now) {
    requestAnimationFrame(renderVisualizer);
    
    // Measure FPS
    const delta = (now - engine.lastFrameTime) / 1000;
    engine.lastFrameTime = now;
    if (delta > 0) {
      engine.fps = Math.round(1 / delta);
      const fpsElem = document.getElementById('metric-fps');
      if (fpsElem && Math.random() < 0.05) fpsElem.textContent = engine.fps;
    }
    
    ctx.fillStyle = '#05080F';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Background grid lines
    ctx.strokeStyle = 'rgba(36, 50, 74, 0.35)';
    ctx.lineWidth = 1;
    const gridStep = 40;
    for (let x = 0; x < canvas.width; x += gridStep) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridStep) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    
    if (!engine.analyser || !engine.isPlaying) {
      // Idle ambient breathing sine wave
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
      ctx.lineWidth = 2;
      const mid = canvas.height / 2;
      for (let x = 0; x < canvas.width; x++) {
        const y = mid + Math.sin(x * 0.015 + now * 0.002) * 12;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      return;
    }
    
    engine.analyser.getByteFrequencyData(dataArray);
    engine.analyser.getByteTimeDomainData(timeDomainArray);
    
    // Calculate RMS Power
    let sumSquares = 0;
    for (let i = 0; i < timeDomainArray.length; i++) {
      const norm = (timeDomainArray[i] - 128) / 128;
      sumSquares += norm * norm;
    }
    const rms = Math.sqrt(sumSquares / timeDomainArray.length);
    const rmsElem = document.getElementById('metric-rms');
    if (rmsElem) rmsElem.textContent = rms.toFixed(2);
    
    // Visualizer rendering depending on current mode
    if (engine.visualizerMode === 'spectrum') {
      const barWidth = (canvas.width / (dataArray.length * 0.65));
      let x = 0;
      
      for (let i = 0; i < dataArray.length * 0.65; i++) {
        const barHeight = (dataArray[i] / 255) * (canvas.height * 0.78);
        const gradient = ctx.createLinearGradient(0, canvas.height, 0, canvas.height - barHeight);
        gradient.addColorStop(0, 'rgba(0, 240, 255, 0.8)');
        gradient.addColorStop(0.6, 'rgba(139, 92, 246, 0.9)');
        gradient.addColorStop(1, '#00F0FF');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, canvas.height - barHeight, barWidth - 2, barHeight);
        
        // Top glow cap
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x, canvas.height - barHeight - 2, barWidth - 2, 2);
        
        x += barWidth;
      }
    } else if (engine.visualizerMode === 'waveform') {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#00F0FF';
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#00F0FF';
      ctx.beginPath();
      
      const sliceWidth = canvas.width * 1.0 / timeDomainArray.length;
      let x = 0;
      
      for (let i = 0; i < timeDomainArray.length; i++) {
        const v = timeDomainArray[i] / 128.0;
        const y = v * (canvas.height / 2);
        
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceWidth;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    
    // Render dynamic particles
    for (let i = engine.particles.length - 1; i >= 0; i--) {
      const p = engine.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.alpha -= p.decay;
      
      if (p.alpha <= 0) {
        engine.particles.splice(i, 1);
        continue;
      }
      
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${p.alpha})`;
      ctx.shadowBlur = 8;
      ctx.shadowColor = `hsl(${p.hue}, 90%, 65%)`;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  requestAnimationFrame(renderVisualizer);
  
  // Canvas Interactive Touch Harmonic Drift
  canvas.addEventListener('mousemove', (e) => {
    if (!engine.isPlaying) return;
    const rect = canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = 1 - (e.clientY - rect.top) / rect.height;
    
    // Modulate cutoff & base freq dynamically
    const dynamicCutoff = 100 + relX * 3500;
    const dynamicFeedback = 0.1 + relY * 0.75;
    
    engine.setCutoffFreq(dynamicCutoff);
    engine.setEchoFeedback(dynamicFeedback);
    
    const filterSlider = document.getElementById('filter-freq');
    const feedbackSlider = document.getElementById('delay-feedback');
    if (filterSlider) filterSlider.value = dynamicCutoff;
    if (feedbackSlider) feedbackSlider.value = dynamicFeedback;
    
    document.getElementById('filter-val').textContent = `${Math.round(dynamicCutoff)} Hz`;
    document.getElementById('feedback-val').textContent = `${Math.round(dynamicFeedback * 100)}%`;
  });
  
  // Diagnostic Console Logger
  function logConsole(msg, type = 'normal') {
    const container = document.getElementById('console-lines');
    if (!container) return;
    const line = document.createElement('div');
    line.className = `line ${type === 'system' ? 'system-line' : type === 'error' ? 'error-line' : type === 'success' ? 'success-line' : ''}`;
    const time = new Date().toISOString().substring(11, 19);
    line.textContent = `[${time}] ${msg}`;
    container.appendChild(line);
    container.scrollTop = container.scrollHeight;
  }
  
  const clearBtn = document.getElementById('console-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const container = document.getElementById('console-lines');
      if (container) container.innerHTML = '';
      logConsole('Diagnostics log cleared.', 'system');
    });
  }
  
  // Welcome Modal / Enter Trigger
  const welcomeModal = document.getElementById('welcome-modal');
  const btnEnter = document.getElementById('btn-enter-app');
  
  btnEnter.addEventListener('click', () => {
    welcomeModal.classList.remove('active');
    engine.initAudio();
    engine.startSoundscape();
    updatePlayButtonUI(true);
    logConsole('Web Audio initialized. AudioContext active.', 'success');
    fetchPresetsFromAPI();
    fetchStatsFromAPI();
  });
  
  // Power Button UI Handlers
  const powerBtn = document.getElementById('audio-power-btn');
  function updatePlayButtonUI(isPlaying) {
    if (isPlaying) {
      powerBtn.classList.add('active');
      powerBtn.querySelector('.power-text').textContent = 'HALT SYNTHESIS';
    } else {
      powerBtn.classList.remove('active');
      powerBtn.querySelector('.power-text').textContent = 'START EXPERIENCING';
    }
  }
  
  powerBtn.addEventListener('click', () => {
    if (engine.isPlaying) {
      engine.stopSoundscape();
      updatePlayButtonUI(false);
      logConsole('Audio engine stopped.', 'system');
    } else {
      engine.startSoundscape();
      updatePlayButtonUI(true);
      logConsole('Audio engine running. Generating harmonic waves.', 'success');
    }
  });
  
  // Controls event listeners
  const masterVol = document.getElementById('master-volume');
  masterVol.addEventListener('input', (e) => {
    engine.setMasterVolume(e.target.value);
    document.getElementById('vol-val').textContent = `${Math.round(e.target.value * 100)}%`;
  });
  
  const baseFreq = document.getElementById('base-freq');
  baseFreq.addEventListener('input', (e) => {
    engine.setBaseFreq(e.target.value);
    document.getElementById('freq-val').textContent = `${parseFloat(e.target.value).toFixed(1)} Hz`;
  });
  
  const lfoFreq = document.getElementById('lfo-freq');
  lfoFreq.addEventListener('input', (e) => {
    engine.setLfoSpeed(e.target.value);
    document.getElementById('lfo-val').textContent = `${parseFloat(e.target.value).toFixed(2)} Hz`;
  });
  
  const filterFreq = document.getElementById('filter-freq');
  filterFreq.addEventListener('input', (e) => {
    engine.setCutoffFreq(e.target.value);
    document.getElementById('filter-val').textContent = `${Math.round(e.target.value)} Hz`;
  });
  
  const delayFeedback = document.getElementById('delay-feedback');
  delayFeedback.addEventListener('input', (e) => {
    engine.setEchoFeedback(e.target.value);
    document.getElementById('feedback-val').textContent = `${Math.round(e.target.value * 100)}%`;
  });
  
  const complexityInput = document.getElementById('complexity-input');
  complexityInput.addEventListener('input', (e) => {
    document.getElementById('complexity-val').textContent = `${Math.round(e.target.value * 100)}%`;
  });
  
  // Wave Selector Buttons
  const waveButtons = document.querySelectorAll('.wave-btn');
  waveButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      waveButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const wave = btn.getAttribute('data-wave');
      engine.setWaveType(wave);
      logConsole(`Oscillator form set to: ${wave.toUpperCase()}`, 'system');
    });
  });
  
  // Melodic Play Keyboard Pads & Keypresses
  const pads = document.querySelectorAll('.synth-pad');
  const keyMap = {};
  
  pads.forEach(pad => {
    const freq = parseFloat(pad.getAttribute('data-freq'));
    const key = pad.getAttribute('data-key');
    keyMap[key.toLowerCase()] = { pad, freq };
    
    pad.addEventListener('mousedown', () => {
      engine.playNote(freq);
      pad.classList.add('key-active');
    });
    pad.addEventListener('mouseup', () => pad.classList.remove('key-active'));
    pad.addEventListener('mouseleave', () => pad.classList.remove('key-active'));
    
    pad.addEventListener('touchstart', (e) => {
      e.preventDefault();
      engine.playNote(freq);
      pad.classList.add('key-active');
    });
    pad.addEventListener('touchend', () => pad.classList.remove('key-active'));
  });
  
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.repeat) return;
    const mapping = keyMap[e.key.toLowerCase()];
    if (mapping) {
      engine.playNote(mapping.freq);
      mapping.pad.classList.add('key-active');
    }
  });
  
  window.addEventListener('keyup', (e) => {
    const mapping = keyMap[e.key.toLowerCase()];
    if (mapping) {
      mapping.pad.classList.remove('key-active');
    }
  });
  
  // Full-Stack API Integration
  async function fetchPresetsFromAPI() {
    const loader = document.getElementById('preset-loading-container');
    const listContainer = document.getElementById('presets-list-container');
    
    try {
      logConsole('Querying Node.js Backend API: GET /api/presets...', 'normal');
      const response = await fetch('/api/presets');
      
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      const data = await response.json();
      const presets = data.presets || engine.cachedPresets;
      renderPresetsList(presets);
      logConsole(`API synchronized. Received ${presets.length} cloud presets.`, 'success');
    } catch (err) {
      logConsole(`API fetch fallback to local cache: ${err.message}`, 'error');
      renderPresetsList(engine.cachedPresets);
    } finally {
      if (loader) loader.classList.add('hidden');
      if (listContainer) listContainer.classList.remove('hidden');
    }
  }
  
  function renderPresetsList(presets) {
    const container = document.getElementById('presets-list-container');
    if (!container) return;
    container.innerHTML = '';
    
    presets.forEach(preset => {
      const card = document.createElement('div');
      card.className = 'preset-card';
      card.innerHTML = `
        <div class="preset-info">
          <span class="preset-title">${preset.name}</span>
          <span class="preset-meta">${preset.wave.toUpperCase()} // ${preset.freq}Hz // CUTOFF ${preset.filter}Hz</span>
        </div>
        <div class="preset-actions">
          <button class="btn-like" data-id="${preset.id}">
            <span>♥</span> <span>${preset.likes || 0}</span>
          </button>
        </div>
      `;
      
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-like')) return;
        applyPreset(preset);
      });
      
      const likeBtn = card.querySelector('.btn-like');
      likeBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        likeBtn.classList.add('liked');
        try {
          await fetch('/api/presets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'like', presetId: preset.id })
          });
          const countSpan = likeBtn.querySelector('span:last-child');
          countSpan.textContent = parseInt(countSpan.textContent) + 1;
        } catch (e) {}
      });
      
      container.appendChild(card);
    });
  }
  
  function applyPreset(preset) {
    document.getElementById('current-orchestration-name').textContent = preset.name;
    document.getElementById('current-orchestration-desc').textContent = preset.mood || 'Cloud procedural orchestration';
    
    // Set engine params
    engine.setWaveType(preset.wave);
    engine.setBaseFreq(preset.freq);
    engine.setCutoffFreq(preset.filter);
    engine.setEchoFeedback(preset.feedback);
    engine.setLfoSpeed(preset.lfo || 0.5);
    
    // Update inputs
    baseFreq.value = preset.freq;
    document.getElementById('freq-val').textContent = `${preset.freq} Hz`;
    filterFreq.value = preset.filter;
    document.getElementById('filter-val').textContent = `${preset.filter} Hz`;
    delayFeedback.value = preset.feedback;
    document.getElementById('feedback-val').textContent = `${Math.round(preset.feedback * 100)}%`;
    lfoFreq.value = preset.lfo || 0.5;
    document.getElementById('lfo-val').textContent = `${(preset.lfo || 0.5).toFixed(2)} Hz`;
    
    // Update wave buttons
    waveButtons.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-wave') === preset.wave);
    });
    
    logConsole(`Applied cloud preset: "${preset.name}"`, 'success');
    if (!engine.isPlaying) {
      engine.startSoundscape();
      updatePlayButtonUI(true);
    }
  }
  
  // Mood Synthesis Form Submission (POST /api/synthesize)
  const synthForm = document.getElementById('synthesis-form');
  const synthSubmitBtn = document.getElementById('synth-submit-btn');
  
  synthForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const moodInput = document.getElementById('mood-input').value.trim();
    const complexity = parseFloat(complexityInput.value);
    
    if (!moodInput) return;
    
    synthSubmitBtn.disabled = true;
    logConsole(`Sending prompt to backend: POST /api/synthesize ("${moodInput}")...`, 'normal');
    
    try {
      const res = await fetch('/api/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: moodInput, complexity: complexity })
      });
      
      let presetData;
      if (res.ok) {
        presetData = await res.json();
        logConsole(`Synthesizer compiled coefficients successfully!`, 'success');
      } else {
        throw new Error('API server unavailable');
      }
      
      applyPreset(presetData);
    } catch (err) {
      logConsole(`API offline. Synthesizing locally: ${err.message}`, 'error');
      
      // Algorithmic offline synthesizer fallback
      const hash = moodInput.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      const waves = ['sine', 'triangle', 'sawtooth'];
      const localPreset = {
        name: `Algorithmic: ${moodInput}`,
        mood: `Locally compiled mood: ${moodInput}`,
        wave: waves[hash % waves.length],
        freq: 60 + (hash % 180),
        filter: 300 + (hash * 3 % 2500),
        feedback: 0.2 + ((hash % 50) / 100),
        lfo: 0.1 + ((hash % 30) / 10)
      };
      applyPreset(localPreset);
    } finally {
      synthSubmitBtn.disabled = false;
    }
  });
  
  // Telemetry Stats API
  async function fetchStatsFromAPI() {
    try {
      const res = await fetch('/api/stats');
      if (res.ok) {
        const data = await res.json();
        const statText = document.getElementById('status-text');
        if (statText) statText.textContent = `API SYNCED (UPTIME ${data.uptime || '99.9%'})`;
      }
    } catch (e) {}
  }
});
