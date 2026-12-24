import * as THREE from 'three';

export interface CarLightState {
  headlights: boolean;
  braking: boolean;
  reversing: boolean;
  indLeft: boolean;
  indRight: boolean;
  blinkOn: boolean;
}

export interface CarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group; // Receives roll/pitch/susp bounce
  cockpitAnchor: THREE.Vector3; // Driver eye position inside bodyGroup
  setColor: (hex: string) => void;
  updateVisuals: (
    steerAngle: number,
    wheelSpin: number,
    speedKmh: number,
    rpmNorm: number,
    gear: number,
    bodyRoll: number,
    bodyPitch: number,
    suspY: number,
    lights: CarLightState,
  ) => void;
}
