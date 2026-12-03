(function () {
  const { $, validate, isEmail, alertBox, qs } = window.RF;
  const form = $("#contact-form");
  const subj = qs("subject"); if (subj) $("#ct-subject").value = subj;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate([
      [$("#ct-name"), v => v ? null : "Enter your name.", "Name"],
      [$("#ct-email"), v => !v ? "Enter your email address." : !isEmail(v) ? "Enter an email like name@example.com." : null, "Email"],
      [$("#ct-msg"), v => v.length < 10 ? "Write a message of at least 10 characters." : null, "Message"]
    ], $("#errsum"))) return;
    const btn = $("button[type=submit]", form); btn.classList.add("is-loading");
    setTimeout(() => {
      const name = $("#ct-name").value.trim().split(" ")[0];
      form.hidden = true;
      const done = $("#contact-done");
      done.hidden = false;
      done.innerHTML = alertBox({ type: "success", title: `Thank you, ${name.replace(/[<>&"]/g, "")}. Message received.`, body: "We answer within one working day (concept prototype: nothing was sent)." }) + `<div class="btn-row mt-24"><a class="btn btn--secondary" href="collection.html">Browse the collection</a></div>`;
      done.focus();
    }, 800);
  });
})();
