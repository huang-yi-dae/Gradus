import {
  ArrowUpRight,
  Building2,
  Check,
  Circle,
  CircleHelp,
  Clock,
  History,
  Lock,
  PenLine,
  ShieldCheck,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import type { ResourceIconName } from "@/lib/resource-display";
import { cn } from "@/utils/utils";

const RESOURCE_ICONS: Record<ResourceIconName, LucideIcon> = {
  check: Check,
  "arrow-up-right": ArrowUpRight,
  lock: Lock,
  x: X,
  clock: Clock,
  circle: Circle,
  sparkles: Sparkles,
  history: History,
  "shield-check": ShieldCheck,
  building: Building2,
  users: Users,
  "pen-line": PenLine,
  "circle-help": CircleHelp,
};

export function ResourceIcon({
  name,
  size = 12,
  className,
}: {
  name: ResourceIconName;
  size?: number;
  className?: string;
}) {
  const Icon = RESOURCE_ICONS[name];
  return <Icon size={size} strokeWidth={2} aria-hidden="true" className={cn("shrink-0", className)} />;
}
