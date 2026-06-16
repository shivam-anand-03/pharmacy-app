import z from "zod";
const safeNumber = z.preprocess((val) => {
  if (
    val === null ||
    val === undefined ||
    val === "" ||
    (typeof val === "number" && isNaN(val))
  ) {
    return undefined;
  }
  if (typeof val === "string") {
    const parsed = parseFloat(val);
    return isNaN(parsed) ? undefined : parsed;
  }
  return val;
}, z.number().optional());

const safeNumberNullable = z.preprocess((val) => {
  if (
    val === null ||
    val === undefined ||
    val === "" ||
    (typeof val === "number" && isNaN(val))
  ) {
    return null;
  }

  if (typeof val === "string") {
    const parsed = parseFloat(val);
    return isNaN(parsed) ? null : parsed;
  }

  return val;
}, z.number().nullable());

const safeNumberRequired = z.preprocess((val) => {
  if (
    val === null ||
    val === undefined ||
    val === "" ||
    (typeof val === "number" && isNaN(val))
  ) {
    return 0;
  }
  if (typeof val === "string") {
    const parsed = parseFloat(val);
    return isNaN(parsed) ? 0 : parsed;
  }
  return val;
}, z.number());

const safePositiveNumber = z.preprocess((val) => {
  if (
    val === null ||
    val === undefined ||
    val === "" ||
    (typeof val === "number" && isNaN(val))
  ) {
    return undefined;
  }
  if (typeof val === "string") {
    const parsed = parseFloat(val);
    return isNaN(parsed) ? undefined : parsed;
  }
  return val;
}, z.number().positive().optional());

export {
  safeNumber,
  safeNumberNullable,
  safeNumberRequired,
  safePositiveNumber,
};
