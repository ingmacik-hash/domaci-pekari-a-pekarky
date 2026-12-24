"use client";

import { useEffect, useState } from "react";

const EVENT = "app:toast";
const VISIBLE_MS = 3200;

/** Krátka správa dole na obrazovke. Text musí byť už preložený. */
export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

export function Toaster() {
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const onToast = (event: Event) => {
      setMessage((event as CustomEvent<string>).detail);
      setVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), VISIBLE_MS);
    };
    window.addEventListener(EVENT, onToast);
    return () => {
      window.removeEventListener(EVENT, onToast);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className={visible ? "toast show" : "toast"} role="status" aria-live="polite">
      {message}
    </div>
  );
}
