import { redirect } from "next/navigation";

/** The first basket screen was replaced by the shared basket at /cart. Old links land there. */
export default function Page() {
  redirect("/cart");
}
