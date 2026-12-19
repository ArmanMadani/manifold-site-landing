import { redirect } from "next/navigation";

// Product is the walkthrough on the home page; keep /product links working
export default function ProductPage() {
  redirect("/#product");
}
