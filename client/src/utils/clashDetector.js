/**
 * Frontend Clash Detector
 * Mirrors server math so UI can do real-time detection without API round-trip
 *
 * Core formula: (S1 < E2) AND (S2 < E1)
 */

export const timeToMinutes = (time) => {
  if (!time) return 0;
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const minutesToTime = (mins) => {
  const h = Math.floor(mins / 60).toString().padStart(2, '0');
  const m = (mins % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
};

export const doClassesClash = (a, b) => {
  if (a.day !== b.day) return false;
  const s1 = timeToMinutes(a.startTime);
  const e1 = timeToMinutes(a.endTime);
  const s2 = timeToMinutes(b.startTime);
  const e2 = timeToMinutes(b.endTime);
  return s1 < e2 && s2 < e1;
};

export const detectAllClashes = (classes) => {
  const clashes = [];
  for (let i = 0; i < classes.length; i++) {
    for (let j = i + 1; j < classes.length; j++) {
      if (doClassesClash(classes[i], classes[j])) {
        const s1 = timeToMinutes(classes[i].startTime);
        const e1 = timeToMinutes(classes[i].endTime);
        const s2 = timeToMinutes(classes[j].startTime);
        const e2 = timeToMinutes(classes[j].endTime);
        clashes.push({
          classA: classes[i],
          classB: classes[j],
          overlapStart: minutesToTime(Math.max(s1, s2)),
          overlapEnd:   minutesToTime(Math.min(e1, e2)),
          overlapMinutes: Math.min(e1, e2) - Math.max(s1, s2),
          day: classes[i].day,
        });
      }
    }
  }
  return clashes;
};

export const getClashingIds = (clashes) => {
  const ids = new Set();
  clashes.forEach(({ classA, classB }) => {
    ids.add(String(classA._id || classA.id));
    ids.add(String(classB._id || classB.id));
  });
  return ids;
};

export const formatDuration = (minutes) => {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

export const DAY_ORDER = {
  Monday: 0, Tuesday: 1, Wednesday: 2,
  Thursday: 3, Friday: 4, Saturday: 5, Sunday: 6,
};

export const DAYS = Object.keys(DAY_ORDER);

export const CLASS_COLORS = [
  '#3B82F6','#10B981','#F59E0B','#8B5CF6','#EF4444',
  '#06B6D4','#F97316','#EC4899','#14B8A6','#84CC16',
];

export const getClassColor = (index) => CLASS_COLORS[index % CLASS_COLORS.length];
