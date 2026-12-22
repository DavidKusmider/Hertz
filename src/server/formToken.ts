// A form of another site can be sent to Hertz, but it cannot contain this
// token: it is made from a cookie that only our own pages can turn into one.
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { siteUrl } from "@/utils/env";
import { formCookie } from "./core/sessions.ts";

export const formToken = async () => {
  const secret = (await cookies()).get(formCookie(siteUrl()).name)?.value;
  return secret ? createHash("sha256").update(`form:${secret}`).digest("hex") : "";
};

export async function isOurForm(form: FormData): Promise<boolean> {
  const expected = Buffer.from(await formToken());
  const received = Buffer.from(String(form.get("token") ?? ""));
  return expected.length > 0 && expected.length === received.length && timingSafeEqual(expected, received);
}
