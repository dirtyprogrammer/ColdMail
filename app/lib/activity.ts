
export type Activity = {
  id: number;
  title: string;
  description: string;
  type: "lead" | "campaign" | "draft";
  createdAt: string;
};

const ACTIVITY_KEY = "coldmail-activity";

export function addActivity(
  title: string,
  description: string,
  type: Activity["type"]
): number {
  if (typeof window === "undefined") return 0;

  try {
    const activities: Activity[] = JSON.parse(
      localStorage.getItem(ACTIVITY_KEY) || "[]"
    );

    const newActivity: Activity = {
      id: Date.now(),
      title,
      description,
      type,
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(
      ACTIVITY_KEY,
      JSON.stringify([newActivity, ...activities].slice(0, 20))
    );

    window.dispatchEvent(new Event("coldmail-activity-updated"));

    return newActivity.id;
  } catch (error) {
    console.error("Could not save activity:", error);
    return 0;
  }
}

export function getActivities(): Activity[] {
  if (typeof window === "undefined") return [];

  try {
    return JSON.parse(localStorage.getItem(ACTIVITY_KEY) || "[]");
  } catch {
    return [];
  }
}

export function clearActivities() {
  if (typeof window === "undefined") return;

  localStorage.removeItem(ACTIVITY_KEY);

  window.dispatchEvent(new Event("coldmail-activity-updated"));
}

export function deleteActivity(id: number) {
  if (typeof window === "undefined") return;

  try {
    const activities: Activity[] = JSON.parse(
      localStorage.getItem(ACTIVITY_KEY) || "[]"
    );

    const updatedActivities = activities.filter(
      (activity) => activity.id !== id
    );

    localStorage.setItem(
      ACTIVITY_KEY,
      JSON.stringify(updatedActivities)
    );

    window.dispatchEvent(new Event("coldmail-activity-updated"));
  } catch (error) {
    console.error("Could not delete activity:", error);
  }
}

export function cleanupOldLeadActivities() {
  if (typeof window === "undefined") return;

  try {
    const activities: Activity[] = JSON.parse(
      localStorage.getItem(ACTIVITY_KEY) || "[]"
    );

    const updatedActivities = activities.filter(
      (activity) => activity.type !== "lead"
    );

    localStorage.setItem(
      ACTIVITY_KEY,
      JSON.stringify(updatedActivities)
    );

    // Remove read-status IDs belonging to deleted activities
    const readIds: number[] = JSON.parse(
      localStorage.getItem("coldmail-read-notifications") || "[]"
    );

    const remainingIds = new Set(
      updatedActivities.map((activity) => activity.id)
    );

    localStorage.setItem(
      "coldmail-read-notifications",
      JSON.stringify(readIds.filter((id) => remainingIds.has(id)))
    );

    window.dispatchEvent(new Event("coldmail-activity-updated"));
  } catch (error) {
    console.error("Could not clean old lead activities:", error);
  }
}