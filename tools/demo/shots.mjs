// The pictures of the README, taken as Nova.
const DESK = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };

export async function takeShots(signIn, SITE) {
  const button = (page, name) => page.getByRole("button", { name });
  const shot = async (page, name) => {
    await page.waitForTimeout(900);
    await page.screenshot({ path: `docs/screenshots/${name}.jpg`, type: "jpeg", quality: 86 });
  };
  const chat = async (page) => {
    await page.goto(`${SITE}/conversations`);
    await page.locator("aside").getByRole("link", { name: /Radio club/ }).click();
    await page.getByPlaceholder("Write a message").waitFor();
    await page.getByRole("log").getByRole("img").first().waitFor();
  };
  const dress = (page, theme, look = "ultraviolet") => page.context().addCookies([{ name: "theme", value: theme, url: SITE }, { name: "look", value: look, url: SITE }]);

  const desk = async () => {
    const page = await signIn("Nova", DESK);
    await dress(page, "light");
    await chat(page);
    await shot(page, "chat");
    await button(page, /^Radio club/).click();
    await shot(page, "group");
    await button(page, /^Photos/).click();
    await shot(page, "photos");
    await dress(page, "dark");
    await page.goto(`${SITE}/friends`);
    await shot(page, "friends");
    await chat(page);
    await button(page, "Conversation options").click();
    await button(page, "Customise the group").click();
    await shot(page, "customise");
    await dress(page, "light");
    await page.goto(`${SITE}/profile`);
    await shot(page, "profile");
    for (const [look, theme] of [["phosphor", "dark"], ["riso", "light"], ["dusk", "dark"]]) {
      await dress(page, theme, look);
      await chat(page);
      await shot(page, `look-${look}`);
    }
    await page.context().clearCookies();
    await dress(page, "light");
    await page.goto(SITE);
    await shot(page, "home");
    await page.goto(`${SITE}/signup`);
    await shot(page, "signup");
    for (const [path, id, theme, name] of [["encryption", "rsa", "light", "docs-encryption"], ["https", "tunnel", "dark", "docs-https"], ["signal", "ratchet", "light", "docs-signal"]]) {
      await dress(page, theme);
      await page.goto(`${SITE}/security/${path}`);
      if (id === "ratchet") {
        await button(page, "Steal Bob’s keys now").click();
        for (const writer of ["Bob", "Ada", "Bob"]) await button(page, `${writer} writes`).click();
      }
      await page.locator(`#${id}`).evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
      await page.waitForTimeout(1200);
      await shot(page, name);
    }
    await page.context().close();
  };
  const phone = async () => {
    const page = await signIn("Nova", PHONE);
    await dress(page, "light");
    await page.goto(`${SITE}/conversations`);
    await page.locator("aside").getByRole("link", { name: /Radio club/ }).waitFor();
    await shot(page, "mobile-list");
    await dress(page, "dark");
    await chat(page);
    await shot(page, "mobile-chat");
    await dress(page, "light");
    await chat(page);
    await button(page, /^Radio club/).click();
    await shot(page, "mobile-group");
    await page.context().close();
  };
  await Promise.all([desk(), phone()]);
}
