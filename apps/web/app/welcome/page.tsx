import type { Metadata } from "next";

import { Landing } from "./landing";

export const metadata: Metadata = {
  title: "Homebox AI — Know what you own, and where it is.",
  description:
    "Ask where things are in plain words, add them from a photo, scan a whole shelf, and hear about warranties before they run out.",
};

export default function WelcomePage() {
  return <Landing />;
}
