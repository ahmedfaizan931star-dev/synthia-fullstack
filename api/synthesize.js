/**
 * Serverless Function: /api/synthesize
 * Computes procedural harmonic and acoustic parameters from natural language prompts.
 */

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const prompt = String(body.prompt || '').trim();
    const complexity = Math.max(0, Math.min(1, parseFloat(body.complexity) || 0.5));

    if (!prompt) {
      return res.status(400).json({ error: 'Missing prompt parameter' });
    }

    // Procedural Seed Calculation from Prompt
    let hash = 0;
    for (let i = 0; i < prompt.length; i++) {
      hash = (hash << 5) - hash + prompt.charCodeAt(i);
      hash |= 0;
    }
    const seed = Math.abs(hash);

    // Determine waveform profile based on prompt mood keywords
    const lowerPrompt = prompt.toLowerCase();
    let wave = 'sine';
    let baseFreq = 110;
    let filter = 500;
    let feedback = 0.45;
    let lfo = 0.5;

    if (lowerPrompt.includes('cosmic') || lowerPrompt.includes('space') || lowerPrompt.includes('deep')) {
      wave = 'sine';
      baseFreq = 55 + (seed % 60);
      filter = 280 + (seed % 350);
      feedback = 0.6 + (complexity * 0.25);
      lfo = 0.15 + (seed % 20) / 100;
    } else if (lowerPrompt.includes('cyber') || lowerPrompt.includes('energy') || lowerPrompt.includes('pulse')) {
      wave = 'sawtooth';
      baseFreq = 120 + (seed % 140);
      filter = 900 + (seed % 1500);
      feedback = 0.45 + (complexity * 0.3);
      lfo = 1.5 + (seed % 40) / 10;
    } else if (lowerPrompt.includes('meditat') || lowerPrompt.includes('zen') || lowerPrompt.includes('calm')) {
      wave = 'triangle';
      baseFreq = 108 + (seed % 108); // 432Hz harmonic derivative
      filter = 450 + (seed % 400);
      feedback = 0.35 + (complexity * 0.2);
      lfo = 0.25 + (seed % 30) / 100;
    } else {
      // Algorithmic procedural dispersion
      const waveOptions = ['sine', 'triangle', 'sawtooth'];
      wave = waveOptions[seed % waveOptions.length];
      baseFreq = 65 + (seed % 220);
      filter = 350 + (seed % 2000) * (0.5 + complexity * 0.5);
      feedback = 0.2 + ((seed % 60) / 100) * (0.8 + complexity * 0.2);
      lfo = 0.1 + ((seed % 50) / 10) * (complexity + 0.2);
    }

    // Format response payload
    const synthesizedData = {
      success: true,
      id: `synth-${Date.now().toString(36)}`,
      name: `Synthesized: ${prompt.substring(0, 24)}`,
      mood: `Orchestrated with complexity ${(complexity * 100).toFixed(0)}%`,
      wave: wave,
      freq: Math.round(baseFreq * 10) / 10,
      filter: Math.round(filter),
      feedback: Math.min(0.92, Math.round(feedback * 100) / 100),
      lfo: Math.round(lfo * 100) / 100,
      telemetry: {
        seed: seed,
        timestamp: new Date().toISOString(),
        engine: 'Synthia-Neural-DSP-v2.4'
      }
    };

    return res.status(200).json(synthesizedData);
  } catch (err) {
    return res.status(500).json({ error: 'Synthesis processing failed', details: err.message });
  }
};
