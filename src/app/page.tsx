import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { parseTabOrder, TAB_ORDER_COOKIE } from "@/lib/nav";

/** Opens whichever tab the user has dragged to the top of the menu. */
export default async function Home() {
  const [first] = parseTabOrder((await cookies()).get(TAB_ORDER_COOKIE)?.value);
  redirect(`/${first}`);
}
