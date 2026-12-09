import React from "react";
import { Link } from "@inertiajs/react";
import { ChevronRight } from "lucide-react";

/** Tabs drawn as cards, so it is obvious they can be pressed. tabs: [{ id, label, hint, Icon, href? }]; a tab with href opens that page. */
export default function TabCards({ tabs, active, onChange, className = "" }) {
  return (
    <div role="tablist" className={`grid gap-3 sm:grid-cols-2 lg:max-w-2xl ${className}`}>
      {tabs.map(({ id, label, hint, Icon, href }) => {
        const selected = active === id;
        const Tag = href ? Link : "button";
        return (
          <Tag
            key={id}
            {...(href ? { href } : { type: "button", onClick: () => onChange(id) })}
            role="tab"
            aria-selected={selected}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 text-left shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-500 ${selected
              ? "border-yellow-400 bg-yellow-50"
              : "border-gray-200 bg-white hover:-translate-y-0.5 hover:border-yellow-400 hover:shadow-md"
              }`}
          >
            <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${selected ? "bg-yellow-400 text-gray-900" : "bg-gray-100 text-gray-500"}`}>
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-gray-900">{label}</span>
              <span className="block text-xs text-gray-500">{hint}</span>
            </span>
            {!selected && <ChevronRight className="h-4 w-4 flex-shrink-0 text-gray-400" />}
          </Tag>
        );
      })}
    </div>
  );
}
