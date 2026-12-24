import { Footer } from "../panels/Chrome";
import { ProjectFinder } from "../projects/Projects";

export function ProjectsPage() {
  return (
    <main tabIndex={-1} className="page">
      <h1>Join something real today</h1>
      <p className="lede">Other groups run these projects, and they need people. Finish the sentence, pick a card and start. No degree needed.</p>
      <ProjectFinder />
      <p className="note">We opened and read every project page before adding it. Projects end and change, so if one has closed, pick another. Progress comes from Zooniverse and the Humanitarian OpenStreetMap Team when they answer.</p>
      <Footer />
    </main>
  );
}
