import i18n from "../translation/i18n";
import { cachedTranslate } from "./cachedTranslations";
import { REQUEST_STATUS } from "./gloabals";

// Firestore always stores the ENGLISH task type / duration label and the
// sub-task id; these helpers turn them into labels in the app language
// (locale files, "taskCatalog" section). Call them at render time and never
// write their result back to Firestore.

/** Stored task type → key under `taskCatalog.types`. */
const TASK_TYPE_KEYS: Record<string, string> = {
  Cleaning: "cleaning",
  Moving: "moving",
  Gardening: "gardening",
  Gaming: "gaming",
  Plumbing: "plumbing",
  Electrical: "electrical",
  Carpentry: "carpentry",
  Painting: "painting",
  Delivery: "delivery",
  Tutoring: "tutoring",
  "Event Setup": "eventSetup",
  Photography: "photography",
  "Pet Care": "petCare",
  Other: "other",
};

/** Labels older app versions could show or store, per duration value. */
const DURATION_VALUES: Record<string, string[]> = {
  less_than_1: ["Less than 1 hour", "< 1 hour"],
  "1_2_hours": ["1-2 hours"],
  "2_4_hours": ["2-4 hours"],
  "4_6_hours": ["4-6 hours"],
  "6_8_hours": ["6-8 hours"],
  full_day: ["Full day (8+ hours)", "Full day"],
  multiple_days: ["Multiple days"],
};

const STATUS_KEYS: Record<string, string> = {
  [REQUEST_STATUS.Active]: "myRequests.txt2",
  [REQUEST_STATUS.Completed]: "myRequests.txt3",
  [REQUEST_STATUS.Cancelled]: "myRequests.txt8",
  [REQUEST_STATUS.Accepted]: "myRequests.txt10",
};

let taskTypeByLabel: Record<string, string> | null = null;

/** Every known label, in every language → stored English task type. */
const getTaskTypeByLabel = () => {
  if (taskTypeByLabel) return taskTypeByLabel;
  const map: Record<string, string> = {};
  const languages = Object.keys(i18n.services?.resourceStore?.data ?? {});
  Object.entries(TASK_TYPE_KEYS).forEach(([taskType, key]) => {
    map[taskType.toLowerCase()] = taskType;
    languages.forEach((lng) => {
      const label = i18n.getResource(
        lng,
        "translation",
        `taskCatalog.types.${key}`,
      );
      if (typeof label === "string") map[label.toLowerCase()] = taskType;
    });
  });
  if (languages.length) taskTypeByLabel = map;
  return map;
};

/**
 * The stored (English) task type. Posts edited in another language by older
 * versions may hold a translated value; known ones are mapped back.
 */
export const toTaskType = (taskType?: string | null): string => {
  if (!taskType) return "";
  if (TASK_TYPE_KEYS[taskType]) return taskType;
  return getTaskTypeByLabel()[taskType.trim().toLowerCase()] ?? taskType;
};

export const isOtherTaskType = (taskType?: string | null) =>
  toTaskType(taskType) === "Other";

export const getTaskTypeLabel = (taskType?: string | null): string => {
  const stored = toTaskType(taskType);
  const key = TASK_TYPE_KEYS[stored];
  return key ? i18n.t(`taskCatalog.types.${key}`) : stored;
};

/** Custom title for "Other" tasks, otherwise the task type label. */
export const getTaskTitle = (
  task?: { taskType?: string; customTaskTitle?: string } | null,
): string =>
  (isOtherTaskType(task?.taskType) && task?.customTaskTitle) ||
  getTaskTypeLabel(task?.taskType);

type SubTaskLike = { id?: string; name?: string; isCustom?: boolean };

const getSubTaskKey = (subTask?: SubTaskLike | null) => {
  if (!subTask?.id || subTask.isCustom) return null;
  const key = `taskCatalog.subTasks.${subTask.id}`;
  return i18n.exists(key) ? key : null;
};

/** Resolved by id, so posts stored with a translated name also work. */
export const getSubTaskLabel = (subTask?: SubTaskLike | null): string => {
  const key = getSubTaskKey(subTask);
  return key ? i18n.t(key) : (subTask?.name ?? "");
};

/** Custom sub-tasks are user text, so those still go through translation. */
export const translateSubTasks = async <T extends SubTaskLike>(
  subTasks?: T[] | null,
): Promise<T[]> =>
  Promise.all(
    (subTasks ?? []).map(async (subTask) => ({
      ...subTask,
      name: getSubTaskKey(subTask)
        ? getSubTaskLabel(subTask)
        : await cachedTranslate(subTask.name),
    })),
  );

export const getDurationLabel = (
  task?: { estimatedDuration?: string; durationLabel?: string } | null,
): string | null => {
  const value = DURATION_VALUES[task?.estimatedDuration ?? ""]
    ? task?.estimatedDuration
    : Object.keys(DURATION_VALUES).find((v) =>
        DURATION_VALUES[v].includes(task?.durationLabel ?? ""),
      );
  if (value) return i18n.t(`taskCatalog.durations.${value}`);
  if (task?.durationLabel) return task.durationLabel;
  return task?.estimatedDuration
    ? i18n.t("taskCatalog.durations.not_specified")
    : null;
};

export const getStatusLabel = (status?: string | null): string =>
  status && STATUS_KEYS[status] ? i18n.t(STATUS_KEYS[status]) : (status ?? "");
