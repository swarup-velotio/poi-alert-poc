/**
 * Core domain types for POI Alert System
 */

export interface PersonIdentifier {
  personId?: string;
  linkedinUrl?: string;
  email?: string;
}

export interface POIConfig {
  frequencyMinutes: number;
  channels: string[];
}

export interface POI {
  id: string;
  identifier: PersonIdentifier;
  config: POIConfig;
  lastRefreshAt?: Date;
  nextRefreshAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Snapshot {
  id: string;
  poiId: string;
  data: Record<string, any>;
  capturedAt: Date;
}

export interface Delta {
  hasChanges: boolean;
  changes: FieldChange[];
}

export interface FieldChange {
  field: string;
  oldValue: any;
  newValue: any;
}

export interface ActionContext {
  poi: POI;
  delta: Delta;
  snapshot: Snapshot;
}

export interface ActionResult {
  action: string;
  success: boolean;
  message?: string;
}

