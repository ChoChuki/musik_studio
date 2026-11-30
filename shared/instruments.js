/* The two trainers share the samples, pitch corrections and voice envelopes. */
window.MusikInstruments = (() => {
  'use strict';
  const presets = {piano: '0000_JCLive_sf2_file', violin: '0400_JCLive_sf2_file'};
  const files = new Map();
  // Measured offsets in cents for the original JCLive violin zones, relative to A4 = 440 Hz.
  const violinOffsets = [[21,58,-4],[59,62,.5],[63,66,-6.2],[67,67,-11.4],[68,70,-11.4],[71,71,-7.8],
    [72,74,-7.8],[75,78,-3.6],[79,79,3],[80,82,3],[83,86,-5.5],[87,87,2],[88,90,2]];

  function loadFile(name) {
    if (window['_tone_' + name]) return Promise.resolve();
    if (!files.has(name)) {
      files.set(name, new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './shared/vendor/' + name + '.js';
        script.onload = resolve;
        script.onerror = () => { script.remove(); reject(new Error('Instrument sample unavailable')); };
        document.head.append(script);
      }).catch(error => { files.delete(name); throw error; }));
    }
    return files.get(name);
  }

  function create(context) {
    const player = new WebAudioFontPlayer();
    const samples = new Map(), loads = new Map();
    async function decode(instrument) {
      const name = presets[instrument];
      if (!name) throw new Error('Unknown instrument');
      await loadFile(name);
      const variable = '_tone_' + name, original = window[variable];
      if (!original) throw new Error('Instrument preset missing');
      player.loader.decodeAfterLoading(context, variable);
      const until = performance.now() + 15000;
      while (!player.loader.loaded(variable)) {
        if (performance.now() >= until) throw new Error('Sample decoding timed out');
        await new Promise(resolve => setTimeout(resolve, 30));
      }
      const preset = instrument === 'piano' ? original : {...original, zones: original.zones.map(zone => {
        const correction = violinOffsets.find(([low, high]) => low === zone.keyRangeLow && high === zone.keyRangeHigh);
        return correction ? {...zone, fineTune: (Number(zone.fineTune) || 0) - correction[2]} : zone;
      })};
      samples.set(instrument, preset);
      return preset;
    }
    function load(instrument) {
      if (!loads.has(instrument)) loads.set(instrument, decode(instrument).catch(error => { loads.delete(instrument); throw error; }));
      return loads.get(instrument);
    }
    function play(instrument, midi, when = context.currentTime, duration = .7, volume = .75, output = context.destination) {
      const preset = samples.get(instrument);
      if (!preset) throw new Error('Instrument not ready');
      const voice = player.queueWaveTable(context, output, preset, when, midi, duration, volume);
      if (!voice) throw new Error('Audio unavailable');
      return voice;
    }
    function stop() { player.cancelQueue(context); }
    return {load, play, stop};
  }
  return {create};
})();
