import { login } from "./actions";

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;
  const from = typeof searchParams.from === "string" ? searchParams.from : "/";

  return (
    <main className="login">
      <form action={login} className="card form">
        <h1>Wandern Ops</h1>
        <input type="hidden" name="from" value={from} />
        <label className="field">
          <span className="field-label">Password</span>
          <input type="password" name="password" autoFocus required autoComplete="current-password" />
        </label>
        {searchParams.error === "1" && <p className="form-error">That password isn&apos;t right. Try again.</p>}
        <button type="submit" className="btn">
          Log in
        </button>
      </form>
    </main>
  );
}
