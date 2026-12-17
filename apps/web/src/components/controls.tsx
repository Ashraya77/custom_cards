"use client";
import type { ComponentProps } from "react";
export function Button({ className = "", ...props }: ComponentProps<"button">) {
  return <button type="button" className={"control " + className} {...props} />;
}
export function Retry() {
  return (
    <Button className="link" onClick={() => window.location.reload()}>
      Try again
    </Button>
  );
}
