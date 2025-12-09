//services/pace.ts
//Author: William Fugate wfugate@bu.edu
//Description: Helper functions for calculating and formatting run statistics
export const calculatePace = (durationSeconds: number, distanceKm: number): string => {
  if (distanceKm === 0) return '--:--'; //handle division by zero
  
  const paceMinPerKm = durationSeconds / distanceKm / 60; //calculate minutes per km
  const paceMin = Math.floor(paceMinPerKm);
  const paceSec = Math.floor((paceMinPerKm - paceMin) * 60); //extract seconds remainder
  
  return `${paceMin}:${paceSec.toString().padStart(2, '0')}`; //format as MM:SS
};

export const formatDuration = (durationSeconds: number): string => {
  const minutes = Math.floor(durationSeconds / 60);
  const seconds = durationSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`; //returns duration string
};