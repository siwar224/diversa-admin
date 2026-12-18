import Image from "next/image";
import { mediaUrl } from "@/lib/api/admin";

export function MediaPreview({ id, alt = "", size = 72 }: { id: string; alt?: string; size?: number }) {
  return <Image className="media-preview" src={mediaUrl(id)} alt={alt} width={size} height={size}
    unoptimized loading="lazy" />;
}
