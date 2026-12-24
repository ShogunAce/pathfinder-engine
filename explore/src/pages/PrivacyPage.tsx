import { Footer } from "../panels/Chrome";
import { Skool } from "../panels/Ui";
export const PrivacyPage = () => (
  <main tabIndex={-1} className="page narrow">
    <h1>Privacy and rules</h1>
    <p className="lede">Last changed 24 December 2026. Written to be read.</p>
    <h2>If you only look around</h2><p>The site does not ask who you are and sets no advertising cookies. Your country, saved projects, half-written ideas and last brief stay in your browser. Our host, Google Cloud, handles your connection and may log technical details such as your IP address. We also use your address for a short time to limit how many AI requests one person can make.</p>
    <p>Projects open on other sites with their own privacy rules. We do not tell them who you are or see what you do there.</p>
    <h2>If you ask for a brief</h2><p>This part is for people aged 18 or older. What you type goes to our server and then to Google, whose Gemini AI writes the brief and searches the web. Google handles it under its <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Gemini API terms</a>. Do not type names, contact details or anything private.</p>
    <p>Your brief is kept in your browser. We store a copy only if you sign in or press Share. A shared brief can be read by anyone who has the link, along with the words you typed. Links are not listed anywhere, and we ask search engines to skip them.</p>
    <h2>If you sign in</h2><p>We use Google sign-in. We store your briefs and how far you got with each one. We can see the name, email address and picture on your Google account. Only you can open your saved briefs through the site. You can delete each one in My Journey, which also deletes its shared link if you made it while signed in.</p>
    <h2>If you post to the wall</h2><p>We store the name you type, the problem, your rating, your idea, the time and a random id for your device. After a person approves it, everyone can see your pick. We do not ask for an email or a phone number.</p><p>If you tap "I would work on this too", we store that same random id and the time, so each device counts once.</p>
    <p>To delete your pick, open the wall on the same device and browser, then press Delete under "Your picks". If you clear your browser data, that link to your pick is lost.</p>
    <h2>Wall rules</h2><ul className="plain"><li>You must be 13 or older to post.</li><li>Use a first name or a nickname.</li><li>No emails, phone numbers, links or social media names.</li><li>Do not name or describe a private person.</li><li>Be kind about the people living with these problems.</li><li>We may hide or remove any pick.</li></ul>
    <h2>What to expect from the AI</h2><ul className="plain"><li>It can be wrong. Check a group and its link before you give it time, money or details.</li><li>It is not medical, legal or financial advice.</li><li>It is not for emergencies. If you or someone else is in danger, contact your local emergency number.</li><li>Do not use it to harm or target anyone, or try to break the service.</li></ul>
    <h2>Projects we list</h2><p>Other groups run them. We read each page before adding it, but we do not control them and we are not paid to list them.</p>
    <h2>Questions, or something to delete</h2><p>Write to us in the <Skool>Innovators of Tomorrow community</Skool>. Tell us the link or the name on the pick, so we can find it.</p>
    <Footer />
  </main>
);
