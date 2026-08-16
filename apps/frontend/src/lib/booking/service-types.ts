export type ServiceType = "SHUTTLE_BUS" | "DOOR2GATE";
export type RideMode = "PRIVATE" | "SHARED";

export const SERVICE_TYPES = {
  SHUTTLE_BUS: "SHUTTLE_BUS",
  DOOR2GATE: "DOOR2GATE",
} as const satisfies Record<string, ServiceType>;

export const RIDE_MODES = {
  PRIVATE: "PRIVATE",
  SHARED: "SHARED",
} as const satisfies Record<string, RideMode>;

export const MAX_SHUTTLE_PASSENGERS = 80;
export const MAX_DOOR2GATE_PRIVATE_PASSENGERS = 4;
export const MAX_DOOR2GATE_SHARED_PASSENGERS = 8;

export function maxPassengersForService(
  serviceType: ServiceType,
  rideMode?: RideMode,
): number {
  if (serviceType === "DOOR2GATE") {
    return rideMode === "SHARED"
      ? MAX_DOOR2GATE_SHARED_PASSENGERS
      : MAX_DOOR2GATE_PRIVATE_PASSENGERS;
  }
  return MAX_SHUTTLE_PASSENGERS;
}

export function serviceLabel(serviceType: ServiceType): string {
  return serviceType === "DOOR2GATE" ? "Door2Gate" : "Shuttle Bus";
}

/** UI label matching hero booking tabs */
export function serviceDisplayLabel(serviceType: ServiceType): string {
  return serviceType === "DOOR2GATE"
    ? "Door to gate greentaxi"
    : "Greenbus shuttle";
}

export function rideModeLabel(rideMode: RideMode): string {
  return rideMode === "PRIVATE" ? "Private car" : "Shared car";
}

export function vehicleTypeLabel(
  serviceType: ServiceType,
  rideMode?: RideMode,
): string {
  if (serviceType === "DOOR2GATE") {
    return rideMode === "SHARED" ? "Shared car" : "Private car";
  }
  return "Shuttle";
}
