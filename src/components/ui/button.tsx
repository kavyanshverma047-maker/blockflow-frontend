"use client";

import { cn } from "@/lib/utils"; // helper we'll create

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {}

export function Button({ className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "px-4 py-2 rounded-md font-medium bg-yellow-400 text-black hover:bg-yellow-500 transition",
        className
      )}
      {...props}
    />
  );
}
