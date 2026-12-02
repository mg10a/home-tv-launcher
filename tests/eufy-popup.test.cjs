const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const html = fs.readFileSync('index.html', 'utf8');
const popup = html.slice(html.indexOf("let eufyLastDoorEvent="), html.indexOf('\nfunction openEufyOverlay('));
const tile = html.slice(html.indexOf('let eufyTileFrameAt='), html.indexOf('\nfunction eufyTileUpdate('));
function setup() {
  let now = Date.parse('2026-12-02T12:00:00Z');
  const image = {hidden: true};
  const c = {Date: class extends Date { static now() { return now; } }, opened: [],
    haStates: {'camera.doorbell': {state: 'idle'}, 'camera.doorbell_dev': {state: 'idle'}},
    document: {hidden: false, getElementById: id => id === 'eufyTileImage' ? image : {classList: {contains: () => !c.overlayOpen}}},
    eufySelectedCamera: '', eufyCameraEntity: () => c.eufySelectedCamera,
    openEufyOverlay: () => c.opened.push(c.eufySelectedCamera), eufyTileUpdate() {}};
  vm.createContext(c); vm.runInContext(popup + '\n' + tile, c);
  const event = (entity = 'event.doorbell_event', type = 'ring', offset = 0) => ({entity_id: entity,
    old_state: {state: new Date(now - 60000).toISOString()},
    new_state: {state: new Date(now + offset).toISOString(), attributes: {event_type: type}}});
  return {c, image, event, advance: ms => {now += ms;}};
}
for (const [entity, camera] of [['event.doorbell_event', 'camera.doorbell'], ['event.doorbell_dev_event', 'camera.doorbell_dev']]) {
  test(`${entity} opens its matching camera`, () => {
    const {c, event} = setup(); c.eufyObserveDoorEvent(event(entity)); assert.deepEqual(c.opened, [camera]);
  });
  for (const state of ['unknown', 'unavailable', 'missing']) test(`${entity} ignores ${state} camera without switching bridges`, () => {
    const {c, event} = setup(); if (state === 'missing') delete c.haStates[camera]; else c.haStates[camera].state = state;
    c.eufyObserveDoorEvent(event(entity)); assert.equal(c.opened.length, 0);
  });
}
test('hidden pages and open overlays never auto-open', () => {
  for (const flag of ['hidden', 'overlayOpen']) { const {c, event} = setup();
    if (flag === 'hidden') c.document.hidden = true; else c.overlayOpen = true;
    c.eufyObserveDoorEvent(event()); assert.equal(c.opened.length, 0);
  }
});
test('only supported event types and known sources open', () => {
  for (const type of ['motion', 'person', 'stranger', 'ring', 'radar_motion', 'loitering']) {
    const {c, event} = setup(); c.eufyObserveDoorEvent(event(undefined, type)); assert.equal(c.opened.length, 1);
  }
  const {c, event} = setup(); c.eufyObserveDoorEvent(event('event.other')); c.eufyObserveDoorEvent(event(undefined, 'other'));
  assert.equal(c.opened.length, 0);
});
test('stale, future, malformed, unchanged and initial availability events stay ignored', () => {
  for (const mutate of [e => {e.new_state.state = 'invalid';}, e => {e.new_state.state = e.old_state.state;},
    e => {e.old_state = null;}, e => {e.old_state.state = 'unknown';}, e => {e.old_state.state = 'unavailable';}, e => {e.new_state = null;}]) {
    const {c, event} = setup(); const e = event(); mutate(e); c.eufyObserveDoorEvent(e); assert.equal(c.opened.length, 0);
  }
  for (const age of [-30001, 5001]) {const {c, event} = setup(); c.eufyObserveDoorEvent(event(undefined, 'ring', age)); assert.equal(c.opened.length, 0);}
});
test('duplicate suppression and shared 15-second cooldown remain intact', () => {
  const {c, event, advance} = setup(); const first = event(); c.eufyObserveDoorEvent(first);
  advance(10000); c.eufyObserveDoorEvent(event('event.doorbell_dev_event')); assert.equal(c.opened.length, 1);
  advance(5000); c.eufyObserveDoorEvent(event()); assert.equal(c.opened.length, 2);
  const duplicate = event(); advance(15000); c.eufyObserveDoorEvent(duplicate); assert.equal(c.opened.length, 2);
});
test('viewed JPEG frames update the tile for either doorbell only', () => {
  for (const camera of ['camera.doorbell', 'camera.doorbell_dev', 'camera.other']) {
    const {c, image} = setup(); c.eufySelectedCamera = camera;
    c.eufyTileRemember('https://example.test/image.jpg'); assert.equal(image.hidden, true);
    c.eufyTileRemember('data:image/jpeg;base64,synthetic'); assert.equal(image.hidden, camera === 'camera.other');
  }
});
