import { proxyDeletion } from "@/lib/deletion-proxy";

export async function POST(request: Request) {
  return proxyDeletion(request, "send-code");
}
