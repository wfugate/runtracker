import AsyncStorage from '@react-native-async-storage/async-storage';

const CURRENT_RUN_KEY = 'current_run_progress';
const UNSYNCED_RUNS_KEY = 'unsynced_runs';

export interface RoutePoint {
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface RunProgress {
  routePoints: RoutePoint[];
  distance: number;
  startTime: number;
}

export interface CompletedRunData {
  user_id: number;
  distance_km: number;
  duration_seconds: number;
  center_lat: number;
  center_lon: number;
  route_data: RoutePoint[];
  timestamp: number; // To identify/sort runs
}

export const saveRunProgress = async (data: RunProgress) => {
  try {
    await AsyncStorage.setItem(CURRENT_RUN_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Error saving run progress:', error);
  }
};

export const getRunProgress = async (): Promise<RunProgress | null> => {
  try {
    const data = await AsyncStorage.getItem(CURRENT_RUN_KEY);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Error getting run progress:', error);
    return null;
  }
};

export const clearRunProgress = async () => {
  try {
    await AsyncStorage.removeItem(CURRENT_RUN_KEY);
  } catch (error) {
    console.error('Error clearing run progress:', error);
  }
};

export const saveUnsyncedRun = async (data: CompletedRunData) => {
  try {
    const existingRuns = await getUnsyncedRuns();
    const newRuns = [...existingRuns, data];
    await AsyncStorage.setItem(UNSYNCED_RUNS_KEY, JSON.stringify(newRuns));
  } catch (error) {
    console.error('Error saving unsynced run:', error);
  }
};

export const getUnsyncedRuns = async (): Promise<CompletedRunData[]> => {
  try {
    const data = await AsyncStorage.getItem(UNSYNCED_RUNS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Error getting unsynced runs:', error);
    return [];
  }
};

export const removeUnsyncedRun = async (timestamp: number) => {
  try {
    const existingRuns = await getUnsyncedRuns();
    const newRuns = existingRuns.filter(run => run.timestamp !== timestamp);
    await AsyncStorage.setItem(UNSYNCED_RUNS_KEY, JSON.stringify(newRuns));
  } catch (error) {
    console.error('Error removing unsynced run:', error);
  }
};
