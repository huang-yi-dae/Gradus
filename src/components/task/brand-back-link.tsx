"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface BrandBackLinkProps {
  href: string;
  children: React.ReactNode;
}

/**
 * 独立详情页返回行：与暖纸书卷语言一致，悬停转墨并微左移。
 */
export function BrandBackLink({ href, children }: BrandBackLinkProps) {
  return (
    <Link
      href={href}
      className="mb-4 inline-flex items-center gap-1.5 text-body-sm font-medium text-text-2 transition-[color,transform] duration-150 ease-out hover:-translate-x-0.5 hover:text-ink"
    >
      <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </Link>
  );
}
