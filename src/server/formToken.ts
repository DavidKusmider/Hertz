// A form of another site can be sent to Hertz, but it cannot contain this
// token: it is made from a cookie that only our own pages can turn into one.
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { formCookie } from "@/utils/supabase/cookie";
import { siteUrl } from "@/utils/env";

export const formToken = () => {
  const secret = cookies().get(formCookie(siteUrl()))?.value;
  return secret ? createHash("sha256").update(`form:${secret}`).digest("hex") : "";
};

export function isOurForm(form: FormData): boolean {
  const expected = Buffer.from(formToken());
  const received = Buffer.from(String(form.get("token") ?? ""));
  return expected.length > 0 && expected.length === received.length && timingSafeEqual(expected, received);
}
