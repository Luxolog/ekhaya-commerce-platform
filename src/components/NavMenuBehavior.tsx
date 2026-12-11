"use client";

import { useEffect } from "react";

export default function NavMenuBehavior() {
  useEffect(() => {
    const menus = Array.from(document.querySelectorAll<HTMLDetailsElement>(".site-nav-menu"));

    const closeOutside = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!menus.some((menu) => menu.contains(target))) {
        menus.forEach((menu) => { menu.open = false; });
      }
    };

    const keepOneOpen = (event: Event) => {
      const opened = event.currentTarget as HTMLDetailsElement;
      if (!opened.open) return;
      menus.forEach((menu) => {
        if (menu !== opened) menu.open = false;
      });
    };

    document.addEventListener("pointerdown", closeOutside);
    menus.forEach((menu) => menu.addEventListener("toggle", keepOneOpen));

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      menus.forEach((menu) => menu.removeEventListener("toggle", keepOneOpen));
    };
  }, []);

  return null;
}
