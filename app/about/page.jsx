import { redirect } from "next/navigation";

// About lives in the essay under the home screen; keep old /about links working
export default function AboutPage() {
  redirect("/#about");
}
