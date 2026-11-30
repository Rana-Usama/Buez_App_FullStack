import { ChristmasColors } from "../../config/christmas";
import { Task } from "../../types/home.types";

export type HolidayIdeaKey = "idea1" | "idea2" | "idea3" | "idea4";

/**
 * Home "Holiday help ideas". Requests have no holiday category, so each idea
 * matches by keyword: a word in the request (title, description, type or
 * sub-tasks) that STARTS with one of the stems ("=word" = whole word only,
 * for short stems like "fir" that would otherwise hit "first"). Stems cover en / de / Swiss
 * German / fr / it / es and are matched per word, so "tree" doesn't hit
 * "street" while "Weihnachtsbaumtransport" still hits "weihnachtsbaum".
 */
export const HOLIDAY_IDEAS: {
  key: HolidayIdeaKey;
  dot: string;
  stems: string[];
}[] = [
  {
    key: "idea1", // Tree transport
    dot: ChristmasColors.pine,
    stems: [
      "tree",
      "=fir",
      "weihnachtsbaum",
      "christbaum",
      "tannenbaum",
      "tanne",
      "wiehnachtsbaum",
      "chrischtbaum",
      "sapin",
      "albero",
      "árbol",
      "arbol",
      "abeto",
      "=pino",
    ],
  },
  {
    key: "idea2", // Decorating
    dot: ChristmasColors.gold,
    stems: [
      "decor",
      "décor",
      "fairy",
      "garland",
      "lights",
      "deko",
      "dekor",
      "schmück",
      "schmueck",
      "lichterkette",
      "guirland",
      "addobb",
      "=luci",
      "adorn",
      "=luces",
    ],
  },
  {
    key: "idea3", // Gift wrapping
    dot: ChristmasColors.berry,
    stems: [
      "gift",
      "wrap",
      "present",
      "geschenk",
      "gschänk",
      "gschenk",
      "verpack",
      "einpack",
      "iipack",
      "cadeau",
      "emball",
      "paquet",
      "regalo",
      "regali",
      "pacchett",
      "envolv",
    ],
  },
  {
    key: "idea4", // Snow clearing
    dot: "#7FB3E8",
    stems: [
      "snow",
      "shovel",
      "plough",
      "plow",
      "schnee",
      "schnä",
      "neige",
      "déneig",
      "deneig",
      "=neve",
      "spalare",
      "nieve",
    ],
  },
];

const WORD_SPLIT = /[\s.,;:!?¡¿()[\]{}"'«»„“”‘’/\\|+&*#@_–—-]+/;

const taskText = (task: Task) =>
  [
    task.description,
    task.customTaskTitle,
    task.taskType,
    ...((task as any).selectedSubTasks || []).flatMap((st: any) => [
      st?.name,
      st?.originalName,
      st?.translatedName,
    ]),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

/** True when the request mentions the idea (see stems above). */
export const matchesHolidayIdea = (task: Task, key: HolidayIdeaKey) => {
  const idea = HOLIDAY_IDEAS.find((i) => i.key === key);
  if (!idea) return true;
  const words = taskText(task).split(WORD_SPLIT);
  return words.some((word) =>
    idea.stems.some((stem) =>
      stem.startsWith("=") ? word === stem.slice(1) : word.startsWith(stem),
    ),
  );
};
