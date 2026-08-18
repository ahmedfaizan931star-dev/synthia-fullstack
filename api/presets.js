/**
 * Serverless Function: /api/presets
 * Handles retrieving soundscape presets and recording user likes/shares.
 */

const INITIAL_PRESETS = [
  {
    id: 'cyber-drift',
    name: 'Cyber Drift Continuum',
    mood: 'Neon deep space traversal with subtle interstellar shimmer',
    wave: 'sine',
    freq: 110,
    filter: 480,
    feedback: 0.55,
    lfo: 0.25,
    likes: 142,
    createdAt: '2025-01-01T00:00:00.000Z'
  },
  {
    id: 'quantum-resonance',
    name: 'Quantum Resonance 432',
    mood: 'Deep meditation harmonic frequency with warm spatial feedback',
    wave: 'triangle',
    freq: 216,
    filter: 820,
    feedback: 0.40,
    lfo: 0.8,
    likes: 98,
    createdAt: '2025-01-05T00:00:00.000Z'
  },
  {
    id: 'solar-aurora',
    name: 'Solar Aurora Borealis',
    mood: 'Atmospheric high energy solar wind shimmer',
    wave: 'sawtooth',
    freq: 73.4,
    filter: 1250,
    feedback: 0.65,
    lfo: 2.2,
    likes: 231,
    createdAt: '2025-01-10T00:00:00.000Z'
  },
  {
    id: 'void-meditation',
    name: 'Sub-Bass Void Chamber',
    mood: 'Heavy sub-harmonic relaxation matrix with resonant echo',
    wave: 'sine',
    freq: 55.0,
    filter: 320,
    feedback: 0.70,
    lfo: 0.12,
    likes: 184,
    createdAt: '2025-01-14T00:00:00.000Z'
  }
];

// In-memory preset storage for runtime lifecycle
let presetsStore = [...INITIAL_PRESETS];

module.exports = async (req, res) => {
  // Set CORS and JSON headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    const search = req.query && req.query.q ? String(req.query.q).toLowerCase() : '';
    let filtered = presetsStore;
    if (search) {
      filtered = presetsStore.filter(p => 
        p.name.toLowerCase().includes(search) || 
        p.mood.toLowerCase().includes(search)
      );
    }
    return res.status(200).json({
      success: true,
      count: filtered.length,
      presets: filtered
    });
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
      
      // Handle Like Upvote
      if (body.action === 'like' && body.presetId) {
        const target = presetsStore.find(p => p.id === body.presetId);
        if (target) {
          target.likes = (target.likes || 0) + 1;
          return res.status(200).json({ success: true, likes: target.likes });
        }
        return res.status(404).json({ success: false, error: 'Preset not found' });
      }

      // Handle New Preset Creation
      if (body.name && body.freq) {
        const newPreset = {
          id: 'custom-' + Date.now().toString(36),
          name: String(body.name).substring(0, 50),
          mood: String(body.mood || 'User generated soundscape').substring(0, 120),
          wave: ['sine', 'triangle', 'sawtooth'].includes(body.wave) ? body.wave : 'sine',
          freq: Math.max(40, Math.min(880, parseFloat(body.freq) || 110)),
          filter: Math.max(80, Math.min(5000, parseFloat(body.filter) || 500)),
          feedback: Math.max(0, Math.min(0.95, parseFloat(body.feedback) || 0.45)),
          lfo: Math.max(0.01, Math.min(15, parseFloat(body.lfo) || 0.5)),
          likes: 1,
          createdAt: new Date().toISOString()
        };
        
        presetsStore.unshift(newPreset);
        return res.status(201).json({ success: true, preset: newPreset });
      }

      return res.status(400).json({ success: false, error: 'Invalid request payload' });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
};
