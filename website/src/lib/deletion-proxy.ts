type Action = "send-code" | "confirm";

export async function proxyDeletion(request: Request, action: Action) {
  const apiUrl = process.env.TRAKIO_API_URL;
  if (!apiUrl) {
    return Response.json({ message: "Account deletion is temporarily unavailable. Please contact support." }, { status: 503 });
  }

  let body: { email?: unknown; otp?: unknown };
  try {
    if (Number(request.headers.get("content-length")) > 1024) throw new Error("Request too large");
    body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid request");
  } catch {
    return Response.json({ message: "Enter a valid email and try again." }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const otp = typeof body.otp === "string" ? body.otp.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return Response.json({ message: "Enter a valid email address." }, { status: 400 });
  }
  if (action === "confirm" && !/^\d{6}$/.test(otp)) {
    return Response.json({ message: "Enter the 6-digit code from your email." }, { status: 400 });
  }

  try {
    const endpoint = new URL(`/api/account/delete/${action}`, apiUrl);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action === "confirm" ? { email, otp } : { email }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => ({}));
    const message = response.ok
      ? result?.data?.message ?? "Request completed."
      : result?.message ?? "Something went wrong. Please try again.";
    return Response.json({ message }, { status: response.status });
  } catch {
    return Response.json({ message: "We couldn't reach Trakio right now. Please try again later." }, { status: 502 });
  }
}
