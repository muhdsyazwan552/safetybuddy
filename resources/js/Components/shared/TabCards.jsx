import React from "react";
import { Link } from "@inertiajs/react";
import { ChevronRight } from "lucide-react";

/** Tabs drawn as cards, so it is obvious they can be pressed. tabs: [{ id, label, hint, Icon, href? }]; a tab with href opens that page. */
export default function TabCards({ tabs, active, onChange, className = "" }) {
  return (
    <div role="tablist" className={`grid gap-4 sm:grid-cols-2 lg:max-w-2xl ${className}`}>
      {tabs.map(({ id, label, hint, Icon, href }) => {
        const selected = active === id;
        const Tag = href ? Link : "button";
        return (
          <Tag
            key={id}
            {...(href ? { href } : { type: "button", onClick: () => onChange(id) })}
            role="tab"
            aria-selected={selected}
            // raised 3D card (card-3d in app.css): the chosen tab is glossy brand yellow, the others white
            style={{ "--card-edge": selected ? "#CA8A04" : "#CBD2DB" }}
            className={`card-3d group relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border px-4 py-3 text-left ${selected
              ? "border-yellow-300 bg-gradient-to-br from-yellow-200 via-yellow-300 to-amber-400"
              : "border-gray-200 bg-gradient-to-b from-white to-gray-100"
              }`}
          >
            <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/50 to-transparent" />
            {selected && <span aria-hidden className="pointer-events-none absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white/25" />}
            <span className={`relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_4px_8px_-3px_rgba(18,23,30,.45)] ${selected
              ? "bg-gradient-to-b from-gray-700 to-gray-900 text-yellow-300"
              : "bg-gradient-to-b from-gray-50 to-gray-200 text-gray-500 group-hover:text-gray-800"
              }`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="block text-sm font-extrabold text-gray-900">{label}</span>
              <span className={`block text-xs ${selected ? "font-medium text-gray-800" : "text-gray-500"}`}>{hint}</span>
            </span>
            {!selected && <ChevronRight className="relative h-4 w-4 flex-shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5" />}
          </Tag>
        );
      })}
    </div>
  );
}
