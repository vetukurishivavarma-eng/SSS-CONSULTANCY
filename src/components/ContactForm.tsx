"use client";
import { useState } from "react";
import type { ApiResult } from "@/lib/validation";

const msgs = { rate_limited: "Too many enquiries from this network. Please try again in an hour.", server: "Something went wrong. Please call or email us.", bad_origin: "Request blocked.", spam: "Request blocked." };

function F({ name, label, type = "text", req = false, auto, fields }: { name: string; label: string; type?: string; req?: boolean; auto?: string; fields: Record<string, string> }) {
  return (
    <div>
      <label htmlFor={name} className="text-sm font-medium">{label}{req && <span aria-hidden className="text-saffron"> *</span>}</label>
      <input id={name} name={name} type={type} required={req} autoComplete={auto} aria-invalid={!!fields[name]} aria-describedby={fields[name] ? `${name}-e` : undefined} className="field mt-1" />
      {fields[name] && <p id={`${name}-e`} className="text-sm text-red-600 dark:text-red-400 mt-1">{fields[name]}</p>}
    </div>
  );
}

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState<string>("");
  const [fields, setFields] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending"); setErr(""); setFields({});
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/enquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }).catch(() => null);
    const r: ApiResult = res ? await res.json().catch(() => ({ ok: false, error: "server" })) : { ok: false, error: "server" };
    if (r.ok) return setState("done");
    setState("idle");
    if (r.error === "validation") setFields(r.fields); else setErr(msgs[r.error]);
  }

  if (state === "done") return <div className="card p-8" role="status"><h3 className="text-xl font-semibold">Thank you</h3><p className="muted mt-2">We have received your enquiry and will get back to you shortly.</p></div>;

  return (
    <form onSubmit={onSubmit} className="card p-6 grid gap-4 sm:grid-cols-2" noValidate>
      <F name="name" label="Name" req auto="name" fields={fields} />
      <F name="email" label="Email" type="email" req auto="email" fields={fields} />
      <F name="phone" label="Phone" type="tel" auto="tel" fields={fields} />
      <F name="company" label="Company" auto="organization" fields={fields} />
      <div className="sm:col-span-2">
        <label htmlFor="message" className="text-sm font-medium">Project details<span aria-hidden className="text-saffron"> *</span></label>
        <textarea id="message" name="message" rows={5} required aria-invalid={!!fields.message} className="field mt-1" />
        {fields.message && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{fields.message}</p>}
      </div>
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {err && <p role="alert" className="sm:col-span-2 text-sm text-red-600 dark:text-red-400">{err}</p>}
      <button disabled={state === "sending"} className="btn btn-primary sm:col-span-2 justify-center disabled:opacity-60">{state === "sending" ? "Sending…" : "Send enquiry"}</button>
    </form>
  );
}
