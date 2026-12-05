
import mark from "@/assets/kairo.svg";

export default function KairoLogo({
  variant = "full",
  size = "md",
  className = "",
}) {
  const dimensions = {
    
    sm: { width: 110, height: 30 },
    md: { width: 168, height: 44 },
    lg: { width: 210, height: 55 },
  };

  const isFull = variant === "full";

  return (
    <img
      src={mark}
      alt="Kairo CRM"
      width={isFull ? dimensions[size].width : 44}
      height={isFull ? dimensions[size].height : 44}
      className={`object-contain ${className}`}
    />
  );
}
