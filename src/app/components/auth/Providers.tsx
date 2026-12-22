import { FaFacebook, FaGithub, FaGoogle, FaLinkedin } from "react-icons/fa6";
import { getT } from "@/i18n/server";
import { formToken } from "@/server/formToken";
import { activeServices } from "@/server/oauth";

const icons = { google: FaGoogle, github: FaGithub, linkedin_oidc: FaLinkedin, facebook: FaFacebook };

/** Only the services whose keys are set. */
const Providers = async () => {
  const t = await getT();
  const providers = await activeServices();
  const token = await formToken();
  if (!providers.length) return null;
  return (
    <>
      <p className="my-5 flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{t("or")}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {providers.map(({ id, label }) => {
          const Icon = icons[id];
          return (
            <form key={id} action="/auth/login" method="post" className="sm:only:col-span-2">
              <input type="hidden" name="provider" value={id} />
              <input type="hidden" name="token" value={token} />
              <button type="submit" aria-label={t("Continue with {name}", { name: label })} className="btn w-full border border-muted">
                <Icon size={18} aria-hidden="true" />{label}
              </button>
            </form>
          );
        })}
      </div>
    </>
  );
};

export default Providers;
