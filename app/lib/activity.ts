import type { Activity, ActivityType, EntityId } from "@/lib/types";
import { STORAGE_KEYS, notifyStorageChange, readStorage, writeStorage } from "@/lib/storage";
import { createId } from "@/lib/utils";

export type { Activity, ActivityType };

const MAX_LOCAL_ACTIVITIES = 200;

export function addActivity(
  title: string,
  description: string,
  type: ActivityType
): EntityId {
  if (typeof window === "undefined") return "";

  try {
    const activities = getActivities();

    const newActivity: Activity = {
      id: createId(),
      title,
      description,
      type,
      createdAt: new Date().toISOString(),
    };

    writeStorage(
      STORAGE_KEYS.activity,
      [newActivity, ...activities].slice(0, MAX_LOCAL_ACTIVITIES)
    );

    window.dispatchEvent(new Event("coldmail-activity-updated"));
    return newActivity.id;
  } catch (error) {
    console.error("Could not save activity:", error);
    return "";
  }
}

export function getActivities(): Activity[] {
  const data = readStorage<Activity[]>(STORAGE_KEYS.activity, []);
  return Array.isArray(data) ? data : [];
}

export function clearActivities(): void {
  if (typeof window === "undefined") return;
  writeStorage(STORAGE_KEYS.activity, []);
  writeStorage(STORAGE_KEYS.readNotifications, []);
  window.dispatchEvent(new Event("coldmail-activity-updated"));
  notifyStorageChange(STORAGE_KEYS.activity);
}

export function deleteActivity(id: EntityId): void {
  if (typeof window === "undefined") return;

  try {
    const updated = getActivities().filter(
      (activity) => String(activity.id) !== String(id)
    );
    writeStorage(STORAGE_KEYS.activity, updated);

    const readIds = readStorage<EntityId[]>(STORAGE_KEYS.readNotifications, []);
    if (Array.isArray(readIds)) {
      writeStorage(
        STORAGE_KEYS.readNotifications,
        readIds.filter((readId) => String(readId) !== String(id))
      );
    }

    window.dispatchEvent(new Event("coldmail-activity-updated"));
  } catch (error) {
    console.error("Could not delete activity:", error);
  }
}

export function getReadNotificationIds(): EntityId[] {
  const data = readStorage<EntityId[]>(STORAGE_KEYS.readNotifications, []);
  return Array.isArray(data) ? data : [];
}

export function markNotificationRead(id: EntityId): void {
  const current = getReadNotificationIds();
  const strId = String(id);
  if (current.some((item) => String(item) === strId)) return;
  writeStorage(STORAGE_KEYS.readNotifications, [...current, id]);
}

export function markAllNotificationsRead(): void {
  const allIds = getActivities().map((activity) => activity.id);
  writeStorage(STORAGE_KEYS.readNotifications, allIds);
}
