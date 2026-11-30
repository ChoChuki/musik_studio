/* Read the written pitch with the same voice used for Ear Trainer questions. */
window.ScoreAudio = (() => {
  'use strict';
  let context, instruments, request = 0;
  function chooseInstrument(requested, midi) {
    const chosen = requested === 'random' ? (midi >= 55 && Math.random() < .5 ? 'violin' : 'piano') : requested;
    const instrument = chosen === 'violin' && midi < 55 ? 'piano' : chosen;
    return {instrument, changed: instrument !== chosen, source: 'soundfont'};
  }
  function stop() { request++; instruments?.stop(); }
  function prepare() {
    if (!context) {
      context = new (window.AudioContext || window.webkitAudioContext)();
      instruments = MusikInstruments.create(context);
    }
    return context.resume();
  }
  async function play(requested, midi) {
    stop();
    const ticket = request;
    const info = chooseInstrument(requested, midi);
    // Resume within the input gesture, including on iOS.
    try {
      await prepare();
      if (request !== ticket || document.hidden) return null;
      await instruments.load(info.instrument);
      if (request !== ticket || document.hidden) return null;
      instruments.play(info.instrument, midi);
      return info;
    } catch (error) {
      if (request !== ticket) return null;
      throw error;
    }
  }
  return {play, stop, prepare:async()=>prepare(), chooseInstrument};
})();
