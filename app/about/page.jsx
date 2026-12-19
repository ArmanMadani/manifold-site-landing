import { redirect } from "next/navigation";

// About is a section of the home page; keep old /about links working
export default function AboutPage() {
  redirect("/#about");
}
