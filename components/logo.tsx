import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  size?: number;
};

export function Logo({ className, size = 32 }: LogoProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 whitespace-nowrap",
        className,
      )}
    >
      <Image
        src="/images/eco_ico.png"
        alt="Eco Logo"
        width={size}
        height={size}
        priority
        className="object-contain"
        style={{ height: "auto" }} // 👈 clave
      />
      <span>
        Smart<span className="ecoverde">Agenda</span>
      </span>
    </span>
  );
}
