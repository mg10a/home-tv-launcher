// Compatibility reader for legacy source-slice fixtures during incremental extraction.
// Runtime loading/order is checked separately against the unmodified HTML.
const fs = require('node:fs');
const path = require('node:path');
function dashboardSource(file) {
  return fs.readFileSync(file, 'utf8').replace(
    /<\/script><script src="((?:\.\/|\.\.\/)(?:eufy-(?:camera|live)|ha-(?:auth|connection))\.js)\?v=\d+"><\/script><script>\n/g,
    (_, src) => '\n' + fs.readFileSync(path.resolve(path.dirname(file), src), 'utf8') + '\n'
  );
}
module.exports = {dashboardSource};
