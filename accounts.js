import { createClient } from "@supabase/supabase-js";
if (SUPA_URL && SUPA_PUBLIC) {
  const supa = createClient(SUPA_URL, SUPA_PUBLIC);
  const el = (id) => document.getElementById(id);
  el("account").hidden = false;
  const status = (s) => (el("membership").textContent = s);
  async function refresh() {
    const {
      data: { user },
    } = await supa.auth.getUser();
    el("credentials").hidden = !!user;
    el("logout").hidden = !user;
    el("members").replaceChildren();
    status("");
    if (!user) return;
    const { data, error } = await supa
      .from("katino_members")
      .select("*")
      .order("email");
    if (error) return status(error.message);
    const me = data.find((row) => row.id === user.id);
    status(
      user.email +
        " · " +
        (me?.pro_until && Date.parse(me.pro_until) > Date.now()
          ? "Pro"
          : "Free"),
    );
    if (!me?.manager) return;
    for (const row of data) {
      const box = document.createElement("p"),
        btn = document.createElement("button");
      const active = Date.parse(row.pro_until) > Date.now();
      box.textContent =
        row.email +
        " · " +
        (active ? row.pro_until.slice(0, 10) : "Free") +
        " ";
      btn.textContent = active ? "لغو / Revoke" : "+30 روز / days";
      btn.onclick = async () => {
        btn.disabled = true;
        const { error } = await supa
          .from("katino_members")
          .update({
            pro_until: active
              ? null
              : new Date(Date.now() + 2592000000).toISOString(),
          })
          .eq("id", row.id);
        if (error) {
          status(error.message);
          btn.disabled = false;
        } else refresh();
      };
      box.append(btn);
      el("members").append(box);
    }
  }
  for (const [id, method] of [
    ["login", "signInWithPassword"],
    ["join", "signUp"],
  ]) {
    el(id).onclick = async () => {
      const { error, data } = await supa.auth[method]({
        email: el("email").value.trim(),
        password: el("password").value,
      });
      el("password").value = "";
      if (error) return status(error.message);
      if (!data.session) return status("ایمیل را تأیید کن / Verify your email");
      refresh();
    };
  }
  el("logout").onclick = async () => {
    await supa.auth.signOut();
    refresh();
  };
  refresh();
}
