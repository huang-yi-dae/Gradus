"use client";

import { ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { auth, useSessionUser } from "@/lib/auth-shim";
import { openMembershipModalWithFeedback } from "./global-membership-modal";

export function PurchaseCreditsButton({ compact = false }: { compact?: boolean }) {
  const user = useSessionUser((state) => state.auth.user);

  function openPurchase() {
    if (user) {
      openMembershipModalWithFeedback("tiers");
    } else {
      void auth.login();
    }
  }

  return (
    <Button
      variant="outline"
      size={compact ? "icon-sm" : "sm"}
      aria-label="购买次数"
      title={user ? "购买次数" : "登录后购买次数"}
      onClick={openPurchase}
    >
      <ShoppingCart size={14} strokeWidth={2} aria-hidden="true" />
      {!compact && "购买次数"}
    </Button>
  );
}
