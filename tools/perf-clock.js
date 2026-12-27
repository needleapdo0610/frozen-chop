'use strict';
/* Fixed clock for the perf harness (tools/perf.test.js, tools/make-save-fixture.js).
   The game reads the local calendar date through `new Date()` (js/outfits.js day()), so pinning only Date.now()
   left the replay dependent on the machine's time zone and day. Here `new Date()` with no arguments and
   Date.now() both return FIXED; `new Date(...)` with arguments, Date.UTC, Date.parse and instanceof behave as usual.
   Require this before the game files load.

   FIXED = 2026-12-27T04:00:00Z is the same calendar date in every zone from UTC-12 to UTC+14:
     UTC                  2026-12-27 04:00
     Asia/Taipei   (+8)   2026-12-27 12:00
     Pacific/Kiritimati (+14) 2026-12-27 18:00
     Etc/GMT+12    (-12)  2026-12-26 16:00  <- outside the range, not used */
const FIXED = Date.UTC(2026, 11, 27, 4, 0, 0);
const RealDate = Date;
function PinnedDate(...args) {
  if (!new.target) return new RealDate(FIXED).toString(); /* Date() called as a function returns the current time as a string */
  return args.length === 0 ? new RealDate(FIXED) : Reflect.construct(RealDate, args, new.target);
}
Object.setPrototypeOf(PinnedDate, RealDate); /* inherits Date.UTC, Date.parse */
PinnedDate.prototype = RealDate.prototype;
PinnedDate.now = () => FIXED;

function pinClock() { globalThis.Date = PinnedDate; }

module.exports = { FIXED, pinClock };
