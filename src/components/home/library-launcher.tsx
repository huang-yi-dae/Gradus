"use client";

import { useState } from "react";
import { Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LibraryModal } from "./library-modal";

export function LibraryLauncher() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="outline" className="h-10 rounded-none px-4 text-body-sm"
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Library size={14} strokeWidth={2} aria-hidden="true" />学习资源库
      </Button>
      {open && <LibraryModal onClose={() => setOpen(false)} />}
    </>
  );
}
