import type { CarId } from '../game/types';

export interface CarSpec {
  id: CarId;
  name: string;
  year: number;
  length: number;
  width: number;
  height: number;
  wheelbase: number;
  frontTrack: number;
  rearTrack: number;
  groundClearance: number;
  wheelRadius: number;
  wheelWidth: number;
  massKg: number;
  powerHp: number;
  torqueNm: number;
  topSpeedKmh: number;
  gears: number;
  gearRatios: number[]; // Speed ceilings km/h per gear (1..N)
  accelForce: number; // Base m/s² in 1st gear
  brakeForce: number; // m/s²
  dragCoeff: number;
  steerMaxRad: number;
  steerRate: number;
  bodyRollGain: number;
  pitchGain: number;
  gripLateral: number;
  handbrakeGrip: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  hornBaseHz: number;
  hornHarmonicHz: number;
  engineBaseHz: number;
  engineMaxHz: number;
  defaultColor: string;
}

export const CAR_SPECS: Record<CarId, CarSpec> = {
  qq2012: {
    id: 'qq2012',
    name: 'Chery QQ',
    year: 2012,
    length: 3.55,
    width: 1.495,
    height: 1.485,
    wheelbase: 2.34,
    frontTrack: 1.295,
    rearTrack: 1.26,
    groundClearance: 0.152,
    wheelRadius: 0.266, // 155/65 R13
    wheelWidth: 0.155,
    massKg: 890,
    powerHp: 68,
    torqueNm: 90,
    topSpeedKmh: 140,
    gears: 5,
    gearRatios: [34, 62, 92, 118, 140],
    accelForce: 6.4, // lively 1st/2nd in city, breathless >100
    brakeForce: 11.5,
    dragCoeff: 0.00052,
    steerMaxRad: 0.56, // tight Casbah U-turn circle
    steerRate: 4.0,
    bodyRollGain: 0.022,
    pitchGain: 0.011,
    gripLateral: 8.6,
    handbrakeGrip: 2.4,
    suspensionStiffness: 65,
    suspensionDamping: 8.5,
    hornBaseHz: 515, // cheerful high beep
    hornHarmonicHz: 650,
    engineBaseHz: 56,
    engineMaxHz: 215,
    defaultColor: '#C8102E',
  },
  logan2011: {
    id: 'logan2011',
    name: 'Dacia Logan',
    year: 2011,
    length: 4.29,
    width: 1.74,
    height: 1.525,
    wheelbase: 2.63,
    frontTrack: 1.48,
    rearTrack: 1.46,
    groundClearance: 0.16,
    wheelRadius: 0.305, // 185/65 R15
    wheelWidth: 0.185,
    massKg: 1055,
    powerHp: 95,
    torqueNm: 140,
    topSpeedKmh: 165,
    gears: 5,
    gearRatios: [38, 70, 106, 138, 165],
    accelForce: 6.8,
    brakeForce: 12.2,
    dragCoeff: 0.00044,
    steerMaxRad: 0.46,
    steerRate: 2.9,
    bodyRollGain: 0.02,
    pitchGain: 0.01,
    gripLateral: 9.2,
    handbrakeGrip: 2.6,
    suspensionStiffness: 58,
    suspensionDamping: 7.8,
    hornBaseHz: 390,
    hornHarmonicHz: 490,
    engineBaseHz: 46,
    engineMaxHz: 175,
    defaultColor: '#F2F2F0',
  },
  accent2010: {
    id: 'accent2010',
    name: 'Hyundai Accent',
    year: 2010,
    length: 4.28,
    width: 1.695,
    height: 1.47,
    wheelbase: 2.5,
    frontTrack: 1.47,
    rearTrack: 1.46,
    groundClearance: 0.155,
    wheelRadius: 0.295, // 185/65 R14
    wheelWidth: 0.185,
    massKg: 1208,
    powerHp: 112,
    torqueNm: 148,
    topSpeedKmh: 175,
    gears: 5,
    gearRatios: [42, 78, 115, 148, 175],
    accelForce: 8.2,
    brakeForce: 13.8,
    dragCoeff: 0.00038,
    steerMaxRad: 0.5,
    steerRate: 3.6,
    bodyRollGain: 0.012,
    pitchGain: 0.007,
    gripLateral: 10.6,
    handbrakeGrip: 2.9,
    suspensionStiffness: 78,
    suspensionDamping: 10.2,
    hornBaseHz: 420,
    hornHarmonicHz: 525,
    engineBaseHz: 50,
    engineMaxHz: 195,
    defaultColor: '#C0C4C8',
  },
  maruti2008: {
    id: 'maruti2008',
    name: 'Suzuki Maruti 800',
    year: 2008,
    length: 3.335,
    width: 1.44,
    height: 1.405,
    wheelbase: 2.175,
    frontTrack: 1.215,
    rearTrack: 1.2,
    groundClearance: 0.17,
    wheelRadius: 0.252, // 145/70 R12
    wheelWidth: 0.145,
    massKg: 640,
    powerHp: 42,
    torqueNm: 62,
    topSpeedKmh: 125,
    gears: 4,
    gearRatios: [30, 56, 86, 125],
    accelForce: 5.2,
    brakeForce: 9.8,
    dragCoeff: 0.00062,
    steerMaxRad: 0.58,
    steerRate: 4.4,
    bodyRollGain: 0.028,
    pitchGain: 0.014,
    gripLateral: 7.8,
    handbrakeGrip: 2.2,
    suspensionStiffness: 52,
    suspensionDamping: 6.8,
    hornBaseHz: 590,
    hornHarmonicHz: 740,
    engineBaseHz: 62,
    engineMaxHz: 235,
    defaultColor: '#1D4E9E',
  },
};
