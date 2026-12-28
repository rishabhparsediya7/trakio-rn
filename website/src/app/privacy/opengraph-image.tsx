import { socialImage } from "@/lib/social-image";

export const alt = "Trakio — Privacy Policy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return socialImage("/privacy");
}
