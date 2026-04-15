/**
 * Clash Detector Utility
 * 
 * Mathematical Model:
 *   Two classes A and B clash if they are on the same day AND their time
 *   intervals overlap.
 *
 *   Overlap condition (interval intersection):
 *     CLASH if: (S1 < E2) AND (S2 < E1)
 *
 *   This is equivalent to: NOT (E1 <= S2 OR E2 <= S1)
 *   i.e., one interval does NOT end before the other starts.
 */

/**
 * Convert HH:MM string to total minutes from midnight
 * @param {string} time - "HH:MM"
 * @returns {number} minutes
 */
const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Convert minutes to readable HH:MM format
 * @param {number} minutes
 * @returns {string}
 */
const minutesToTime = (minutes) => {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
};

/**
 * Check if two classes clash using interval overlap mathematics.
 * 
 * Core formula: (S1 < E2) AND (S2 < E1)
 * Same-day constraint is applied first.
 *
 * @param {Object} classA - { day, startTime, endTime }
 * @param {Object} classB - { day, startTime, endTime }
 * @returns {boolean} true if they clash
 */
const doClassesClash = (classA, classB) => {
  // Must be on the same day
  if (classA.day !== classB.day) return false;

  const s1 = timeToMinutes(classA.startTime);
  const e1 = timeToMinutes(classA.endTime);
  const s2 = timeToMinutes(classB.startTime);
  const e2 = timeToMinutes(classB.endTime);

  // Interval overlap formula: S1 < E2 AND S2 < E1
  return s1 < e2 && s2 < e1;
};

/**
 * Calculate overlap duration in minutes
 * @param {Object} classA 
 * @param {Object} classB 
 * @returns {number} overlap minutes (0 if no clash)
 */
const getOverlapDuration = (classA, classB) => {
  if (!doClassesClash(classA, classB)) return 0;

  const s1 = timeToMinutes(classA.startTime);
  const e1 = timeToMinutes(classA.endTime);
  const s2 = timeToMinutes(classB.startTime);
  const e2 = timeToMinutes(classB.endTime);

  const overlapStart = Math.max(s1, s2);
  const overlapEnd = Math.min(e1, e2);
  return overlapEnd - overlapStart;
};

/**
 * Detect all clashes in a list of classes.
 * Returns an array of clash pairs with metadata.
 *
 * @param {Array} classes - Array of class objects
 * @returns {Array} clashes - Array of { classA, classB, overlapMinutes, overlapStart, overlapEnd }
 */
const detectAllClashes = (classes) => {
  const clashes = [];

  for (let i = 0; i < classes.length; i++) {
    for (let j = i + 1; j < classes.length; j++) {
      const classA = classes[i];
      const classB = classes[j];

      if (doClassesClash(classA, classB)) {
        const s1 = timeToMinutes(classA.startTime);
        const e1 = timeToMinutes(classA.endTime);
        const s2 = timeToMinutes(classB.startTime);
        const e2 = timeToMinutes(classB.endTime);

        const overlapStart = Math.max(s1, s2);
        const overlapEnd = Math.min(e1, e2);

        clashes.push({
          classA: {
            id: classA._id || classA.id,
            subject: classA.subject,
            day: classA.day,
            startTime: classA.startTime,
            endTime: classA.endTime,
          },
          classB: {
            id: classB._id || classB.id,
            subject: classB.subject,
            day: classB.day,
            startTime: classB.startTime,
            endTime: classB.endTime,
          },
          overlapMinutes: overlapEnd - overlapStart,
          overlapStart: minutesToTime(overlapStart),
          overlapEnd: minutesToTime(overlapEnd),
          day: classA.day,
        });
      }
    }
  }

  return clashes;
};

/**
 * Get set of clashing class IDs
 * @param {Array} clashes
 * @returns {Set} set of IDs that participate in at least one clash
 */
const getClashingIds = (clashes) => {
  const ids = new Set();
  clashes.forEach(({ classA, classB }) => {
    ids.add(String(classA.id));
    ids.add(String(classB.id));
  });
  return ids;
};

/**
 * Find free time slots in a day given a list of classes
 * @param {Array} classes - classes on a specific day
 * @param {number} dayStart - day start in minutes (default 8:00 = 480)
 * @param {number} dayEnd   - day end in minutes (default 20:00 = 1200)
 * @param {number} minDuration - minimum free slot in minutes (default 30)
 * @returns {Array} free slots { startTime, endTime, duration }
 */
const findFreeSlots = (classes, dayStart = 480, dayEnd = 1200, minDuration = 30) => {
  if (classes.length === 0) {
    return [{
      startTime: minutesToTime(dayStart),
      endTime: minutesToTime(dayEnd),
      duration: dayEnd - dayStart,
    }];
  }

  // Sort classes by start time
  const sorted = [...classes].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  );

  const freeSlots = [];
  let cursor = dayStart;

  for (const cls of sorted) {
    const start = timeToMinutes(cls.startTime);
    const end = timeToMinutes(cls.endTime);

    if (start > cursor && (start - cursor) >= minDuration) {
      freeSlots.push({
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(start),
        duration: start - cursor,
      });
    }
    cursor = Math.max(cursor, end);
  }

  // Check after last class
  if (dayEnd > cursor && (dayEnd - cursor) >= minDuration) {
    freeSlots.push({
      startTime: minutesToTime(cursor),
      endTime: minutesToTime(dayEnd),
      duration: dayEnd - cursor,
    });
  }

  return freeSlots;
};

module.exports = {
  timeToMinutes,
  minutesToTime,
  doClassesClash,
  getOverlapDuration,
  detectAllClashes,
  getClashingIds,
  findFreeSlots,
};
