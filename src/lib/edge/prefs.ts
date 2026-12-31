import { WIDGET_IDS, type Prefs, type WidgetId } from "./types.ts";

export function defaultPrefs(): Prefs {
  return {
    theme: "light",
    name: "",
    currencyCode: "IRT",
    currencySymbol: "تومان",
    currencyPosition: "suffix",
    decimals: 0,
    grouping: true,
    weekStartsOn: 6,
    dateFormat: "medium",
    widgets: WIDGET_IDS.map((id) => ({ id, visible: true })),
    welcomed: false,
  };
}

function isWidgetId(value: string): value is WidgetId {
  return (WIDGET_IDS as string[]).includes(value);
}

export function mergePrefs(input: Partial<Prefs> | undefined): Prefs {
  const base = defaultPrefs();
  if (!input) return base;
  const saved = Array.isArray(input.widgets) ? input.widgets : [];
  const ids: WidgetId[] = [];
  for (const widget of saved) {
    if (widget && isWidgetId(widget.id) && !ids.includes(widget.id)) ids.push(widget.id);
  }
  for (const id of WIDGET_IDS) if (!ids.includes(id)) ids.push(id);
  const widgets = ids.map((id) => {
    const found = saved.find((widget) => widget?.id === id);
    return { id, visible: found ? Boolean(found.visible) : true };
  });
  const week = input.weekStartsOn;
  const decimals = input.decimals;
  return {
    theme: input.theme === "dark" ? "dark" : "light",
    name: typeof input.name === "string" ? input.name.slice(0, 40) : "",
    currencyCode:
      typeof input.currencyCode === "string" && input.currencyCode.trim()
        ? input.currencyCode.trim().slice(0, 8)
        : base.currencyCode,
    currencySymbol:
      typeof input.currencySymbol === "string" && input.currencySymbol.trim()
        ? input.currencySymbol.trim().slice(0, 12)
        : base.currencySymbol,
    currencyPosition: input.currencyPosition === "prefix" ? "prefix" : "suffix",
    decimals: Number.isInteger(decimals) && (decimals as number) >= 0 && (decimals as number) <= 4 ? (decimals as number) : base.decimals,
    grouping: input.grouping !== false,
    weekStartsOn: week === 0 || week === 1 || week === 6 ? week : base.weekStartsOn,
    dateFormat: input.dateFormat === "iso" || input.dateFormat === "long" ? input.dateFormat : "medium",
    widgets,
    welcomed: Boolean(input.welcomed),
  };
}
