export const calcDeadTime = (
  length: number, // mm
  innerDiameter: number, // mm
  flowRate: number, // mL/min
): number => {
  return (
    (length * Math.PI * Math.pow(innerDiameter / 2, 2) * 0.65) /
    (flowRate * 1000)
  );
};
