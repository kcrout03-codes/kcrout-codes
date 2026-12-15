/**
 * Canonical units.
 *
 * Every length stored in a FloorPlanSpec is in integer-friendly MILLIMETRES
 * regardless of the project's display units. Areas are reported in SQUARE
 * METRES. Conversion to feet/inches happens only at the presentation edge,
 * which keeps geometry, area maths and validation deterministic and free of
 * mixed-unit bugs.
 */
import { z } from "zod";

export const DisplayUnitsSchema = z.enum(["imperial", "metric"]);
export type DisplayUnits = z.infer<typeof DisplayUnitsSchema>;

export const MM_PER_FOOT = 304.8;
export const MM_PER_INCH = 25.4;
export const SQ_FT_PER_SQ_M = 10.763910416709722;

export const feetToMm = (ft: number): number => ft * MM_PER_FOOT;
export const mmToFeet = (mm: number): number => mm / MM_PER_FOOT;
export const metresToMm = (m: number): number => m * 1000;
export const mmToMetres = (mm: number): number => mm / 1000;

export const sqMToSqFt = (sqM: number): number => sqM * SQ_FT_PER_SQ_M;
export const sqFtToSqM = (sqFt: number): number => sqFt / SQ_FT_PER_SQ_M;
export const sqMmToSqM = (sqMm: number): number => sqMm / 1_000_000;

/** Convert an area entered in the user's display units to square metres. */
export function areaToSqM(value: number, units: DisplayUnits): number {
  return units === "imperial" ? sqFtToSqM(value) : value;
}

/** Convert square metres to the user's display units. */
export function areaFromSqM(sqM: number, units: DisplayUnits): number {
  return units === "imperial" ? sqMToSqFt(sqM) : sqM;
}

/** Format a length in mm for display, e.g. 12'-6" or 3.81 m. */
export function formatLength(mm: number, units: DisplayUnits): string {
  if (units === "metric") {
    return `${(mm / 1000).toFixed(2)} m`;
  }
  const totalInches = Math.round(mm / MM_PER_INCH);
  const sign = totalInches < 0 ? "-" : "";
  const abs = Math.abs(totalInches);
  const feet = Math.floor(abs / 12);
  const inches = abs % 12;
  return `${sign}${feet}'-${inches}"`;
}

/** Format an area in m² for display, e.g. "215 sf" or "20.0 m²". */
export function formatArea(sqM: number, units: DisplayUnits): string {
  return units === "imperial"
    ? `${Math.round(sqMToSqFt(sqM)).toLocaleString("en-US")} sf`
    : `${sqM.toFixed(1)} m²`;
}
